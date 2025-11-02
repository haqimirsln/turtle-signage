const express = require('express');
const mysql = require('mysql2');
const path = require('path');
const multer = require('multer');
const fs = require('fs');

const app = express();
const port = 3000;

// Database connection
const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '', // Change this to your MySQL password
    database: 'turtle_tracking'
});

// Connect to database
db.connect((err) => {
    if (err) {
        console.error('Database connection failed:', err);
        return;
    }
    console.log('Connected to MySQL database');
});

// ==================== MIDDLEWARE ====================
// IMPORTANT: Increase payload limits for large file uploads
app.use(express.json({ limit: '100mb' }));
app.use(express.urlencoded({ limit: '100mb', extended: true }));

// Serve static files
app.use(express.static('public'));

// ==================== MULTER CONFIGURATION ====================
// Configure multer for video uploads
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        const uploadDir = path.join(__dirname, 'public', 'videos');
        // Create directory if it doesn't exist
        if (!fs.existsSync(uploadDir)) {
            fs.mkdirSync(uploadDir, { recursive: true });
        }
        cb(null, uploadDir);
    },
    filename: function (req, file, cb) {
        // Generate unique filename with original extension
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        const ext = path.extname(file.originalname);
        cb(null, 'video-' + uniqueSuffix + ext);
    }
});

const upload = multer({
    storage: storage,
    limits: { 
        fileSize: 100 * 1024 * 1024, // 100MB limit
        fieldSize: 100 * 1024 * 1024  // 100MB field size
    },
    fileFilter: function (req, file, cb) {
        const allowedTypes = /mp4|avi|mov|wmv|flv|mkv|webm/;
        const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
        const mimetype = file.mimetype.startsWith('video/');
        
        if (mimetype && extname) {
            return cb(null, true);
        } else {
            cb(new Error('Only video files are allowed!'));
        }
    }
});

// ==================== HTML ROUTES ====================
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/display', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'display.html'));
});

app.get('/admin', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});

// ==================== TURTLE DATA API ROUTES ====================

// Get summary data for dashboard cards
app.get('/api/summary', (req, res) => {
    const query = `
        SELECT 
            species,
            SUM(nesting_count) as total_nesting,
            SUM(eggs_count) as total_eggs
        FROM turtle_data 
        GROUP BY species
    `;
    
    db.query(query, (err, results) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json(results);
    });
});

// Get yearly data for chart
app.get('/api/yearly-data', (req, res) => {
    const query = `
        SELECT 
            year,
            SUM(nesting_count) as total_nesting
        FROM turtle_data 
        GROUP BY year 
        ORDER BY year
    `;
    
    db.query(query, (err, results) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json(results);
    });
});

// Get all turtle data for admin table
app.get('/api/data', (req, res) => {
    const query = 'SELECT * FROM turtle_data ORDER BY year DESC, species';
    
    db.query(query, (err, results) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json(results);
    });
});

// Add new turtle data entry
app.post('/api/data', (req, res) => {
    const { species, year, nesting_count, eggs_count } = req.body;
    const query = 'INSERT INTO turtle_data (species, year, nesting_count, eggs_count) VALUES (?, ?, ?, ?)';
    
    db.query(query, [species, year, nesting_count, eggs_count], (err, result) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json({ id: result.insertId, message: 'Data added successfully' });
    });
});

// Update existing turtle data entry
app.put('/api/data/:id', (req, res) => {
    const { id } = req.params;
    const { species, year, nesting_count, eggs_count } = req.body;
    const query = 'UPDATE turtle_data SET species = ?, year = ?, nesting_count = ?, eggs_count = ? WHERE id = ?';
    
    db.query(query, [species, year, nesting_count, eggs_count, id], (err, result) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json({ message: 'Data updated successfully' });
    });
});

// Delete turtle data entry
app.delete('/api/data/:id', (req, res) => {
    const { id } = req.params;
    const query = 'DELETE FROM turtle_data WHERE id = ?';
    
    db.query(query, [id], (err, result) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json({ message: 'Data deleted successfully' });
    });
});

// ==================== VIDEO API ROUTES ====================

// Get all active videos for display (ordered by display_order)
app.get('/api/videos', (req, res) => {
    const query = 'SELECT * FROM videos WHERE is_active = TRUE ORDER BY display_order, id';
    
    db.query(query, (err, results) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json(results);
    });
});

// Get all videos for admin (including inactive)
app.get('/api/videos/all', (req, res) => {
    const query = 'SELECT * FROM videos ORDER BY display_order, id';
    
    db.query(query, (err, results) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json(results);
    });
});

// Upload video with metadata
app.post('/api/videos/upload', upload.single('video'), (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: 'No file uploaded' });
        }
        
        const { title, caption, display_order, is_active } = req.body;
        const filename = req.file.filename;
        
        const query = 'INSERT INTO videos (title, filename, caption, display_order, is_active) VALUES (?, ?, ?, ?, ?)';
        
        db.query(query, [
            title || 'Untitled Video', 
            filename, 
            caption || '', 
            display_order || 0, 
            is_active !== 'false'
        ], (err, result) => {
            if (err) {
                // Delete uploaded file if database insert fails
                fs.unlinkSync(req.file.path);
                return res.status(500).json({ error: err.message });
            }
            res.json({ 
                id: result.insertId, 
                filename: filename,
                message: 'Video uploaded successfully',
                size: req.file.size,
                originalName: req.file.originalname
            });
        });
    } catch (error) {
        // Clean up file if error occurs
        if (req.file && req.file.path) {
            try {
                fs.unlinkSync(req.file.path);
            } catch (unlinkError) {
                console.error('Error deleting file:', unlinkError);
            }
        }
        res.status(500).json({ error: error.message });
    }
});

// Add new video (manual entry without upload)
app.post('/api/videos', (req, res) => {
    const { title, filename, caption, display_order, is_active } = req.body;
    const query = 'INSERT INTO videos (title, filename, caption, display_order, is_active) VALUES (?, ?, ?, ?, ?)';
    
    db.query(query, [title, filename, caption || '', display_order || 0, is_active !== false], (err, result) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json({ id: result.insertId, message: 'Video added successfully' });
    });
});

// Update existing video
app.put('/api/videos/:id', (req, res) => {
    const { id } = req.params;
    const { title, filename, caption, display_order, is_active } = req.body;
    const query = 'UPDATE videos SET title = ?, filename = ?, caption = ?, display_order = ?, is_active = ? WHERE id = ?';
    
    db.query(query, [title, filename, caption, display_order, is_active, id], (err, result) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json({ message: 'Video updated successfully' });
    });
});

// Delete video
app.delete('/api/videos/:id', (req, res) => {
    const { id } = req.params;
    
    // First, get the filename to delete the physical file
    db.query('SELECT filename FROM videos WHERE id = ?', [id], (err, results) => {
        if (err) {
            return res.status(500).json({ error: err.message });
        }
        
        if (results.length > 0) {
            const filename = results[0].filename;
            const filePath = path.join(__dirname, 'public', 'videos', filename);
            
            // Delete from database
            db.query('DELETE FROM videos WHERE id = ?', [id], (err, result) => {
                if (err) {
                    return res.status(500).json({ error: err.message });
                }
                
                // Delete physical file
                if (fs.existsSync(filePath)) {
                    try {
                        fs.unlinkSync(filePath);
                        console.log('Deleted video file:', filename);
                    } catch (unlinkError) {
                        console.error('Error deleting file:', unlinkError);
                    }
                }
                
                res.json({ message: 'Video deleted successfully' });
            });
        } else {
            res.status(404).json({ error: 'Video not found' });
        }
    });
});

// Toggle video active status
app.patch('/api/videos/:id/toggle', (req, res) => {
    const { id } = req.params;
    const query = 'UPDATE videos SET is_active = NOT is_active WHERE id = ?';
    
    db.query(query, [id], (err, result) => {
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }
        res.json({ message: 'Video status toggled successfully' });
    });
});

// ==================== ERROR HANDLING ====================
// Handle multer errors
app.use((error, req, res, next) => {
    if (error instanceof multer.MulterError) {
        if (error.code === 'LIMIT_FILE_SIZE') {
            return res.status(400).json({ 
                error: 'File too large. Maximum size is 100MB.' 
            });
        }
        return res.status(400).json({ error: error.message });
    }
    next(error);
});

// ==================== START SERVER ====================
app.listen(port, () => {
    console.log(`Server running at http://localhost:${port}`);
    console.log('Make sure your MySQL database is running and configured correctly.');
    console.log('Video upload limit: 100MB');
    console.log('Upload directory: public/videos');
});