// Global variables
let editingId = null;
let allData = [];
let filteredData = [];
let editingVideoId = null;
let allVideos = [];

// Main initialization
document.addEventListener('DOMContentLoaded', () => {
    initializeAdmin();
    setupEventListeners();
    setDefaultYear();
    setupFileUpload();
});

// Initialize admin panel
async function initializeAdmin() {
    try {
        await loadData();
        await loadVideos();
    } catch (error) {
        console.error('Error initializing admin panel:', error);
        showNotification('Failed to load data. Please refresh the page.', 'error');
    }
}

// ==================== TAB SWITCHING ====================
function switchTab(tabName) {
    // Hide all tabs
    document.querySelectorAll('.tab-content').forEach(tab => {
        tab.classList.remove('active');
    });
    
    // Remove active from all buttons
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    
    // Show selected tab
    document.getElementById(`${tabName}-tab`).classList.add('active');
    event.target.classList.add('active');
}

// ==================== FILE UPLOAD FUNCTIONS ====================
function setupFileUpload() {
    const fileInput = document.getElementById('videoFile');
    const fileUploadWrapper = document.getElementById('fileUploadWrapper');
    const removeFileBtn = document.getElementById('removeFile');
    
    if (!fileInput || !fileUploadWrapper) return;
    
    // File input change event
    fileInput.addEventListener('change', handleFileSelect);
    
    // Remove file button
    if (removeFileBtn) {
        removeFileBtn.addEventListener('click', clearFileSelection);
    }
    
    // Drag and drop events
    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
        fileUploadWrapper.addEventListener(eventName, preventDefaults, false);
    });
    
    function preventDefaults(e) {
        e.preventDefault();
        e.stopPropagation();
    }
    
    ['dragenter', 'dragover'].forEach(eventName => {
        fileUploadWrapper.addEventListener(eventName, () => {
            fileUploadWrapper.classList.add('dragover');
        }, false);
    });
    
    ['dragleave', 'drop'].forEach(eventName => {
        fileUploadWrapper.addEventListener(eventName, () => {
            fileUploadWrapper.classList.remove('dragover');
        }, false);
    });
    
    fileUploadWrapper.addEventListener('drop', handleDrop, false);
}

function handleDrop(e) {
    const dt = e.dataTransfer;
    const files = dt.files;
    
    if (files.length > 0) {
        const fileInput = document.getElementById('videoFile');
        fileInput.files = files;
        handleFileSelect();
    }
}

function handleFileSelect() {
    const fileInput = document.getElementById('videoFile');
    const file = fileInput.files[0];
    
    if (!file) return;
    
    // Validate file type
    const allowedTypes = ['video/mp4', 'video/avi', 'video/mov', 'video/wmv', 'video/flv', 'video/mkv', 'video/quicktime', 'video/x-msvideo', 'video/x-matroska'];
    if (!allowedTypes.includes(file.type) && !file.name.match(/\.(mp4|avi|mov|wmv|flv|mkv)$/i)) {
        showNotification('Please select a valid video file (MP4, AVI, MOV, WMV, FLV, MKV)', 'error');
        clearFileSelection();
        return;
    }
    
    // Validate file size (100MB)
    const maxSize = 100 * 1024 * 1024;
    if (file.size > maxSize) {
        showNotification('File size must be less than 100MB', 'error');
        clearFileSelection();
        return;
    }
    
    // Display file info
    const fileName = document.getElementById('fileName');
    const fileSize = document.getElementById('fileSize');
    const fileUploadWrapper = document.getElementById('fileUploadWrapper');
    const fileSelected = document.getElementById('fileSelected');
    
    if (fileName) fileName.textContent = file.name;
    if (fileSize) fileSize.textContent = `(${formatFileSize(file.size)})`;
    if (fileUploadWrapper) fileUploadWrapper.style.display = 'none';
    if (fileSelected) fileSelected.style.display = 'flex';
}

function clearFileSelection() {
    const fileInput = document.getElementById('videoFile');
    const fileUploadWrapper = document.getElementById('fileUploadWrapper');
    const fileSelected = document.getElementById('fileSelected');
    const uploadProgress = document.getElementById('uploadProgress');
    const progressFill = document.getElementById('progressFill');
    
    if (fileInput) fileInput.value = '';
    if (fileUploadWrapper) fileUploadWrapper.style.display = 'block';
    if (fileSelected) fileSelected.style.display = 'none';
    if (uploadProgress) uploadProgress.style.display = 'none';
    if (progressFill) {
        progressFill.style.width = '0%';
        progressFill.textContent = '0%';
    }
}

function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
}

// ==================== TURTLE DATA FUNCTIONS ====================
function setupEventListeners() {
    // Turtle data form submission
    const dataForm = document.getElementById('dataForm');
    if (dataForm) {
        dataForm.addEventListener('submit', handleFormSubmit);
        dataForm.addEventListener('reset', handleFormReset);
    }
    
    const cancelEditBtn = document.getElementById('cancelEdit');
    if (cancelEditBtn) {
        cancelEditBtn.addEventListener('click', cancelEdit);
    }
    
    const refreshBtn = document.getElementById('refreshTable');
    if (refreshBtn) {
        refreshBtn.addEventListener('click', refreshTable);
    }
    
    const searchInput = document.getElementById('searchInput');
    if (searchInput) {
        searchInput.addEventListener('input', handleSearch);
    }
    
    // Video form submission
    const videoForm = document.getElementById('videoForm');
    if (videoForm) {
        videoForm.addEventListener('submit', handleVideoFormSubmit);
    }
    
    const cancelVideoEditBtn = document.getElementById('cancelVideoEdit');
    if (cancelVideoEditBtn) {
        cancelVideoEditBtn.addEventListener('click', cancelVideoEdit);
    }
    
    const refreshVideoBtn = document.getElementById('refreshVideoTable');
    if (refreshVideoBtn) {
        refreshVideoBtn.addEventListener('click', refreshVideoTable);
    }
    
    // Modal event listeners
    setupModalListeners();
    setupFormValidation();
}

function setupModalListeners() {
    const modal = document.getElementById('confirmModal');
    const closeModal = document.getElementById('closeModal');
    const confirmNo = document.getElementById('confirmNo');
    
    if (closeModal) closeModal.addEventListener('click', hideModal);
    if (confirmNo) confirmNo.addEventListener('click', hideModal);
    if (modal) {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) hideModal();
        });
    }
}

function setupFormValidation() {
    const inputs = document.querySelectorAll('#dataForm input, #dataForm select');
    inputs.forEach(input => {
        input.addEventListener('blur', validateField);
        input.addEventListener('input', clearFieldError);
    });
}

function setDefaultYear() {
    const yearInput = document.getElementById('year');
    if (yearInput && !yearInput.value) {
        yearInput.value = new Date().getFullYear();
    }
}

async function loadData() {
    try {
        showTableLoading();
        const response = await fetch('/api/data');
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        allData = await response.json();
        filteredData = [...allData];
        renderTable(filteredData);
        hideTableLoading();
        
    } catch (error) {
        console.error('Error loading data:', error);
        showNotification('Error loading data. Please try again.', 'error');
        hideTableLoading();
        showEmptyState();
    }
}

function renderTable(data) {
    const tbody = document.getElementById('dataTableBody');
    const tableContainer = document.getElementById('tableContainer');
    const emptyState = document.getElementById('emptyState');
    
    if (!tbody) return;
    
    tbody.innerHTML = '';
    
    if (data.length === 0) {
        showEmptyState();
        return;
    }
    
    if (tableContainer) tableContainer.style.display = 'block';
    if (emptyState) emptyState.style.display = 'none';
    
    data.forEach((item) => {
        const row = createTableRow(item);
        tbody.appendChild(row);
    });
}

function createTableRow(item) {
    const row = document.createElement('tr');
    
    const lastUpdated = item.updated_at ? 
        new Date(item.updated_at).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'short',
            day: 'numeric'
        }) : 'N/A';
    
    row.innerHTML = `
        <td>
            <span class="species-badge ${item.species.toLowerCase().replace(' ', '-')}-badge">
                ${item.species}
            </span>
        </td>
        <td><strong>${item.year}</strong></td>
        <td>${formatNumber(item.nesting_count)}</td>
        <td>${formatNumber(item.eggs_count)}</td>
        <td><small>${lastUpdated}</small></td>
        <td class="action-buttons">
            <button class="btn btn-edit" onclick="editData(${item.id}, '${item.species}', ${item.year}, ${item.nesting_count}, ${item.eggs_count})" title="Edit entry">
                ✏️ Edit
            </button>
            <button class="btn btn-danger" onclick="confirmDelete(${item.id}, '${item.species}', ${item.year})" title="Delete entry">
                🗑️ Delete
            </button>
        </td>
    `;
    
    return row;
}

async function handleFormSubmit(event) {
    event.preventDefault();
    
    if (!validateForm()) return;
    
    const formData = getFormData();
    const submitBtn = document.getElementById('submitBtn');
    
    setFormDisabled(true);
    if (submitBtn) submitBtn.textContent = editingId ? 'Updating...' : 'Adding...';
    
    try {
        let response;
        if (editingId) {
            response = await fetch(`/api/data/${editingId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            });
        } else {
            response = await fetch('/api/data', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            });
        }
        
        if (response.ok) {
            const message = editingId ? 'Data updated successfully!' : 'Data added successfully!';
            showNotification(message, 'success');
            resetForm();
            await loadData();
        } else {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to save data');
        }
    } catch (error) {
        console.error('Error saving data:', error);
        showNotification(error.message || 'Error saving data. Please try again.', 'error');
    } finally {
        setFormDisabled(false);
        if (submitBtn) submitBtn.textContent = 'Add Entry';
    }
}

function getFormData() {
    return {
        species: document.getElementById('species').value,
        year: parseInt(document.getElementById('year').value),
        nesting_count: parseInt(document.getElementById('nesting').value),
        eggs_count: parseInt(document.getElementById('eggs').value)
    };
}

function validateForm() {
    const species = document.getElementById('species').value;
    const year = document.getElementById('year').value;
    const nesting = document.getElementById('nesting').value;
    const eggs = document.getElementById('eggs').value;
    
    let isValid = true;
    
    if (!species) {
        showFieldError('species', 'Please select a species');
        isValid = false;
    }
    
    if (!year || year < 1990 || year > 2030) {
        showFieldError('year', 'Please enter a valid year (1990-2030)');
        isValid = false;
    }
    
    if (!nesting || nesting < 0) {
        showFieldError('nesting', 'Please enter a valid nesting count');
        isValid = false;
    }
    
    if (!eggs || eggs < 0) {
        showFieldError('eggs', 'Please enter a valid eggs count');
        isValid = false;
    }
    
    return isValid;
}

function showFieldError(fieldId, message) {
    const field = document.getElementById(fieldId);
    if (!field) return;
    
    clearFieldError({ target: field });
    
    field.style.borderColor = '#e74c3c';
    field.style.backgroundColor = '#fdf2f2';
    
    const errorDiv = document.createElement('div');
    errorDiv.className = 'field-error';
    errorDiv.textContent = message;
    errorDiv.style.cssText = `
        color: #e74c3c;
        font-size: 0.85rem;
        margin-top: 0.25rem;
    `;
    
    field.parentNode.appendChild(errorDiv);
}

function clearFieldError(event) {
    const field = event.target;
    field.style.borderColor = '';
    field.style.backgroundColor = '';
    
    const errorDiv = field.parentNode.querySelector('.field-error');
    if (errorDiv) errorDiv.remove();
}

function validateField(event) {
    const field = event.target;
    const value = field.value.trim();
    
    clearFieldError(event);
    
    if (field.id === 'species' && !value) {
        showFieldError('species', 'Species is required');
    } else if (field.id === 'year' && (!value || value < 1990 || value > 2030)) {
        showFieldError('year', 'Enter a year between 1990 and 2030');
    } else if ((field.id === 'nesting' || field.id === 'eggs') && (!value || value < 0)) {
        showFieldError(field.id, 'Enter a number greater than or equal to 0');
    }
}

function setFormDisabled(disabled) {
    const formElements = document.querySelectorAll('#dataForm input, #dataForm select, #dataForm button');
    formElements.forEach(element => {
        element.disabled = disabled;
    });
}

function editData(id, species, year, nesting, eggs) {
    editingId = id;
    
    document.getElementById('species').value = species;
    document.getElementById('year').value = year;
    document.getElementById('nesting').value = nesting;
    document.getElementById('eggs').value = eggs;
    
    document.getElementById('formTitle').textContent = 'Edit Entry';
    document.getElementById('submitBtn').textContent = 'Update Entry';
    document.getElementById('submitBtn').className = 'btn btn-edit';
    document.getElementById('cancelEdit').style.display = 'inline-block';
    
    document.getElementById('dataForm').scrollIntoView({ behavior: 'smooth' });
    document.getElementById('species').focus();
}

function confirmDelete(id, species, year) {
    const modal = document.getElementById('confirmModal');
    const message = document.getElementById('confirmMessage');
    const confirmYes = document.getElementById('confirmYes');
    
    if (!modal || !message || !confirmYes) return;
    
    message.textContent = `Are you sure you want to delete the ${species} entry for ${year}? This action cannot be undone.`;
    
    const newConfirmYes = confirmYes.cloneNode(true);
    confirmYes.parentNode.replaceChild(newConfirmYes, confirmYes);
    
    newConfirmYes.addEventListener('click', () => {
        deleteData(id);
        hideModal();
    });
    
    modal.style.display = 'block';
}

async function deleteData(id) {
    try {
        const response = await fetch(`/api/data/${id}`, {
            method: 'DELETE'
        });
        
        if (response.ok) {
            showNotification('Data deleted successfully!', 'success');
            await loadData();
        } else {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to delete data');
        }
    } catch (error) {
        console.error('Error deleting data:', error);
        showNotification(error.message || 'Error deleting data. Please try again.', 'error');
    }
}

function resetForm() {
    editingId = null;
    
    document.getElementById('dataForm').reset();
    
    document.getElementById('formTitle').textContent = 'Add New Entry';
    document.getElementById('submitBtn').textContent = 'Add Entry';
    document.getElementById('submitBtn').className = 'btn btn-primary';
    document.getElementById('cancelEdit').style.display = 'none';
    
    document.querySelectorAll('.field-error').forEach(error => error.remove());
    document.querySelectorAll('#dataForm input, #dataForm select').forEach(field => {
        field.style.borderColor = '';
        field.style.backgroundColor = '';
    });
    
    setDefaultYear();
}

function handleFormReset() {
    setTimeout(() => {
        resetForm();
    }, 10);
}

function cancelEdit() {
    resetForm();
}

function handleSearch(event) {
    const searchTerm = event.target.value.toLowerCase().trim();
    
    if (!searchTerm) {
        filteredData = [...allData];
    } else {
        filteredData = allData.filter(item => 
            item.species.toLowerCase().includes(searchTerm) ||
            item.year.toString().includes(searchTerm) ||
            item.nesting_count.toString().includes(searchTerm) ||
            item.eggs_count.toString().includes(searchTerm)
        );
    }
    
    renderTable(filteredData);
}

async function refreshTable() {
    const refreshBtn = document.getElementById('refreshTable');
    if (refreshBtn) {
        refreshBtn.disabled = true;
        refreshBtn.textContent = '🔄 Refreshing...';
    }
    
    try {
        await loadData();
        showNotification('Data refreshed successfully!', 'success');
    } catch (error) {
        showNotification('Failed to refresh data', 'error');
    } finally {
        if (refreshBtn) {
            refreshBtn.disabled = false;
            refreshBtn.textContent = '🔄 Refresh';
        }
    }
}

// ==================== VIDEO MANAGEMENT FUNCTIONS ====================

async function loadVideos() {
    try {
        showVideoTableLoading();
        const response = await fetch('/api/videos/all');
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        allVideos = await response.json();
        renderVideoTable(allVideos);
        hideVideoTableLoading();
        
    } catch (error) {
        console.error('Error loading videos:', error);
        showNotification('Error loading videos. Please try again.', 'error');
        hideVideoTableLoading();
        showVideoEmptyState();
    }
}

function renderVideoTable(videos) {
    const tbody = document.getElementById('videoTableBody');
    const tableContainer = document.getElementById('videoTableContainer');
    const emptyState = document.getElementById('videoEmptyState');
    
    if (!tbody) return;
    
    tbody.innerHTML = '';
    
    if (videos.length === 0) {
        showVideoEmptyState();
        return;
    }
    
    if (tableContainer) tableContainer.style.display = 'block';
    if (emptyState) emptyState.style.display = 'none';
    
    videos.forEach((video) => {
        const row = createVideoTableRow(video);
        tbody.appendChild(row);
    });
}

function createVideoTableRow(video) {
    const row = document.createElement('tr');
    
    const statusBadge = video.is_active ? 
        '<span class="status-badge active">Active</span>' : 
        '<span class="status-badge inactive">Inactive</span>';
    
    const caption = video.caption && video.caption.length > 50 ? 
        video.caption.substring(0, 50) + '...' : 
        (video.caption || '-');
    
    const safeTitle = escapeHtml(video.title);
    const safeCaption = escapeHtml(video.caption || '');
    
    row.innerHTML = `
        <td><strong>${video.display_order}</strong></td>
        <td>${video.title}</td>
        <td><code>${video.filename}</code></td>
        <td><small>${caption}</small></td>
        <td>${statusBadge}</td>
        <td class="action-buttons">
            <button class="btn btn-edit" onclick="editVideo(${video.id}, '${safeTitle}', '${video.filename}', '${safeCaption}', ${video.display_order}, ${video.is_active})" title="Edit video">
                ✏️ Edit
            </button>
            <button class="btn btn-danger" onclick="confirmDeleteVideo(${video.id}, '${safeTitle}')" title="Delete video">
                🗑️ Delete
            </button>
            <button class="btn btn-small" onclick="toggleVideoStatus(${video.id})" title="Toggle active status">
                ${video.is_active ? '👁️' : '👁️‍🗨️'}
            </button>
        </td>
    `;
    
    return row;
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

async function handleVideoFormSubmit(event) {
    event.preventDefault();
    
    const fileInput = document.getElementById('videoFile');
    const videoFile = fileInput ? fileInput.files[0] : null;
    
    // Check if we're editing (no file required) or adding new (file required)
    if (!editingVideoId && !videoFile) {
        showNotification('Please select a video file', 'error');
        return;
    }
    
    const submitBtn = document.getElementById('videoSubmitBtn');
    const uploadProgress = document.getElementById('uploadProgress');
    const progressFill = document.getElementById('progressFill');
    
    submitBtn.disabled = true;
    submitBtn.textContent = editingVideoId ? 'Updating...' : 'Uploading...';
    
    if (uploadProgress) uploadProgress.style.display = 'block';
    
    try {
        if (editingVideoId) {
            // Update existing video (without file upload)
            const formData = {
                title: document.getElementById('videoTitle').value,
                caption: document.getElementById('videoCaption').value,
                display_order: parseInt(document.getElementById('displayOrder').value) || 0,
                is_active: document.getElementById('isActive').value === 'true'
            };
            
            const response = await fetch(`/api/videos/${editingVideoId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            });
            
            if (response.ok) {
                showNotification('Video updated successfully!', 'success');
                resetVideoForm();
                await loadVideos();
            } else {
                const errorData = await response.json();
                throw new Error(errorData.error || 'Failed to update video');
            }
            
            if (uploadProgress) uploadProgress.style.display = 'none';
            submitBtn.disabled = false;
            submitBtn.textContent = 'Update Video';
            
        } else {
            // Upload new video
            const formData = new FormData();
            formData.append('video', videoFile);
            formData.append('title', document.getElementById('videoTitle').value);
            formData.append('caption', document.getElementById('videoCaption').value);
            formData.append('display_order', document.getElementById('displayOrder').value || 0);
            formData.append('is_active', document.getElementById('isActive').value);
            
            // Use XMLHttpRequest for progress tracking
            await new Promise((resolve, reject) => {
                const xhr = new XMLHttpRequest();
                
                // Track upload progress
                xhr.upload.addEventListener('progress', (e) => {
                    if (e.lengthComputable && progressFill) {
                        const percentComplete = Math.round((e.loaded / e.total) * 100);
                        progressFill.style.width = percentComplete + '%';
                        progressFill.textContent = percentComplete + '%';
                    }
                });
                
                // Handle completion
                xhr.addEventListener('load', () => {
                    if (uploadProgress) uploadProgress.style.display = 'none';
                    submitBtn.disabled = false;
                    submitBtn.textContent = 'Upload Video';
                    
                    if (xhr.status === 200) {
                        showNotification('Video uploaded successfully!', 'success');
                        resetVideoForm();
                        loadVideos();
                        resolve();
                    } else {
                        try {
                            const error = JSON.parse(xhr.responseText);
                            reject(new Error(error.error || 'Upload failed'));
                        } catch (e) {
                            reject(new Error('Upload failed'));
                        }
                    }
                });
                
                xhr.addEventListener('error', () => {
                    if (uploadProgress) uploadProgress.style.display = 'none';
                    submitBtn.disabled = false;
                    submitBtn.textContent = 'Upload Video';
                    reject(new Error('Network error during upload'));
                });
                
                xhr.open('POST', '/api/videos/upload');
                xhr.send(formData);
            });
        }
        
    } catch (error) {
        console.error('Error saving video:', error);
        showNotification(error.message || 'Error saving video', 'error');
        if (uploadProgress) uploadProgress.style.display = 'none';
        submitBtn.disabled = false;
        submitBtn.textContent = editingVideoId ? 'Update Video' : 'Upload Video';
    }
}

function editVideo(id, title, filename, caption, order, isActive) {
    editingVideoId = id;
    
    document.getElementById('videoTitle').value = title;
    document.getElementById('videoCaption').value = caption;
    document.getElementById('displayOrder').value = order;
    document.getElementById('isActive').value = isActive ? 'true' : 'false';
    
    // Hide file upload section when editing
    const fileUploadContainer = document.querySelector('.file-upload-container');
    if (fileUploadContainer) {
        fileUploadContainer.style.display = 'none';
    }
    
    document.getElementById('videoFormTitle').textContent = 'Edit Video';
    document.getElementById('videoSubmitBtn').textContent = 'Update Video';
    document.getElementById('videoSubmitBtn').className = 'btn btn-edit';
    document.getElementById('cancelVideoEdit').style.display = 'inline-block';
    
    document.getElementById('videoForm').scrollIntoView({ behavior: 'smooth' });
    document.getElementById('videoTitle').focus();
}

function confirmDeleteVideo(id, title) {
    const modal = document.getElementById('confirmModal');
    const message = document.getElementById('confirmMessage');
    const confirmYes = document.getElementById('confirmYes');
    
    if (!modal || !message || !confirmYes) return;
    
    message.textContent = `Are you sure you want to delete the video "${title}"? This action cannot be undone.`;
    
    const newConfirmYes = confirmYes.cloneNode(true);
    confirmYes.parentNode.replaceChild(newConfirmYes, confirmYes);
    
    newConfirmYes.addEventListener('click', () => {
        deleteVideo(id);
        hideModal();
    });
    
    modal.style.display = 'block';
}

async function deleteVideo(id) {
    try {
        const response = await fetch(`/api/videos/${id}`, {
            method: 'DELETE'
        });
        
        if (response.ok) {
            showNotification('Video deleted successfully!', 'success');
            await loadVideos();
        } else {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to delete video');
        }
    } catch (error) {
        console.error('Error deleting video:', error);
        showNotification(error.message || 'Error deleting video. Please try again.', 'error');
    }
}

async function toggleVideoStatus(id) {
    try {
        const response = await fetch(`/api/videos/${id}/toggle`, {
            method: 'PATCH'
        });
        
        if (response.ok) {
            showNotification('Video status updated!', 'success');
            await loadVideos();
        } else {
            throw new Error('Failed to toggle status');
        }
    } catch (error) {
        console.error('Error toggling video status:', error);
        showNotification('Error updating status', 'error');
    }
}

function resetVideoForm() {
    editingVideoId = null;
    
    document.getElementById('videoForm').reset();
    document.getElementById('displayOrder').value = '0';
    
    // Show file upload section
    const fileUploadContainer = document.querySelector('.file-upload-container');
    if (fileUploadContainer) {
        fileUploadContainer.style.display = 'block';
    }
    
    clearFileSelection();
    
    document.getElementById('videoFormTitle').textContent = 'Add New Video';
    document.getElementById('videoSubmitBtn').textContent = 'Upload Video';
    document.getElementById('videoSubmitBtn').className = 'btn btn-primary';
    document.getElementById('cancelVideoEdit').style.display = 'none';
}

function cancelVideoEdit() {
    resetVideoForm();
}

async function refreshVideoTable() {
    const refreshBtn = document.getElementById('refreshVideoTable');
    if (refreshBtn) {
        refreshBtn.disabled = true;
        refreshBtn.textContent = '🔄 Refreshing...';
    }
    
    try {
        await loadVideos();
        showNotification('Videos refreshed successfully!', 'success');
    } catch (error) {
        showNotification('Failed to refresh videos', 'error');
    } finally {
        if (refreshBtn) {
            refreshBtn.disabled = false;
            refreshBtn.textContent = '🔄 Refresh';
        }
    }
}

// ==================== UI HELPER FUNCTIONS ====================

function showTableLoading() {
    const loading = document.getElementById('tableLoading');
    const container = document.getElementById('tableContainer');
    const emptyState = document.getElementById('emptyState');
    
    if (loading) loading.style.display = 'block';
    if (container) container.style.display = 'none';
    if (emptyState) emptyState.style.display = 'none';
}

function hideTableLoading() {
    const loading = document.getElementById('tableLoading');
    if (loading) loading.style.display = 'none';
}

function showEmptyState() {
    const container = document.getElementById('tableContainer');
    const emptyState = document.getElementById('emptyState');
    
    if (container) container.style.display = 'none';
    if (emptyState) emptyState.style.display = 'block';
}

function showVideoTableLoading() {
    const loading = document.getElementById('videoTableLoading');
    const container = document.getElementById('videoTableContainer');
    const emptyState = document.getElementById('videoEmptyState');
    
    if (loading) loading.style.display = 'block';
    if (container) container.style.display = 'none';
    if (emptyState) emptyState.style.display = 'none';
}

function hideVideoTableLoading() {
    const loading = document.getElementById('videoTableLoading');
    if (loading) loading.style.display = 'none';
}

function showVideoEmptyState() {
    const container = document.getElementById('videoTableContainer');
    const emptyState = document.getElementById('videoEmptyState');
    
    if (container) container.style.display = 'none';
    if (emptyState) emptyState.style.display = 'block';
}

function showModal() {
    const modal = document.getElementById('confirmModal');
    if (modal) modal.style.display = 'block';
}

function hideModal() {
    const modal = document.getElementById('confirmModal');
    if (modal) modal.style.display = 'none';
}

function showNotification(message, type = 'info') {
    const existingNotification = document.getElementById('notification');
    if (existingNotification) {
        existingNotification.remove();
    }
    
    const notification = document.createElement('div');
    notification.id = 'notification';
    notification.className = `notification ${type}`;
    notification.textContent = message;
    
    const colors = {
        success: { bg: '#d4edda', text: '#155724', border: '#28a745' },
        error: { bg: '#f8d7da', text: '#721c24', border: '#e74c3c' },
        info: { bg: '#d1ecf1', text: '#0c5460', border: '#3498db' }
    };
    
    const color = colors[type] || colors.info;
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background-color: ${color.bg};
        color: ${color.text};
        padding: 1rem 1.5rem;
        border-radius: 5px;
        border-left: 4px solid ${color.border};
        box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
        z-index: 1000;
        max-width: 400px;
        opacity: 0;
        transform: translateX(100%);
        transition: all 0.3s ease;
    `;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.style.opacity = '1';
        notification.style.transform = 'translateX(0)';
    }, 100);
    
    setTimeout(() => {
        notification.style.opacity = '0';
        notification.style.transform = 'translateX(100%)';
        setTimeout(() => {
            if (notification.parentNode) {
                notification.remove();
            }
        }, 300);
    }, type === 'error' ? 7000 : 4000);
}

function formatNumber(num) {
    if (num === null || num === undefined || isNaN(num)) {
        return '0';
    }
    return parseInt(num).toLocaleString();
}

// Add CSS for species badges, status badges, and file upload
const style = document.createElement('style');
style.textContent = `
    .species-badge {
        padding: 0.25rem 0.75rem;
        border-radius: 20px;
        font-size: 0.8rem;
        font-weight: 600;
        text-transform: uppercase;
    }
    
    .green-turtle-badge {
        background-color: #d4edda;
        color: #155724;
        border: 1px solid #c3e6cb;
    }
    
    .hawksbill-turtle-badge {
        background-color: #fff3cd;
        color: #856404;
        border: 1px solid #ffeaa7;
    }
    
    .status-badge {
        padding: 0.25rem 0.75rem;
        border-radius: 20px;
        font-size: 0.75rem;
        font-weight: 600;
        text-transform: uppercase;
    }
    
    .status-badge.active {
        background-color: #d4edda;
        color: #155724;
        border: 1px solid #c3e6cb;
    }
    
    .status-badge.inactive {
        background-color: #f8d7da;
        color: #721c24;
        border: 1px solid #f5c6cb;
    }
    
    .action-buttons {
        white-space: nowrap;
    }
    
    .action-buttons .btn {
        margin-right: 0.5rem;
        font-size: 0.85rem;
    }
    
    .tab-container {
        display: flex;
        gap: 0.5rem;
        margin-bottom: 2rem;
        border-bottom: 2px solid #e0e0e0;
        padding-bottom: 0;
    }
    
    .tab-btn {
        background: none;
        border: none;
        padding: 1rem 2rem;
        font-size: 1rem;
        font-weight: 600;
        cursor: pointer;
        color: #666;
        border-bottom: 3px solid transparent;
        transition: all 0.3s;
    }
    
    .tab-btn:hover {
        color: #3498db;
        background-color: #f8f9fa;
    }
    
    .tab-btn.active {
        color: #3498db;
        border-bottom-color: #3498db;
    }
    
    .tab-content {
        display: none;
    }
    
    .tab-content.active {
        display: block;
    }
    
    code {
        background-color: #f4f4f4;
        padding: 0.2rem 0.4rem;
        border-radius: 3px;
        font-family: 'Courier New', monospace;
        font-size: 0.85rem;
    }
    
    textarea {
        width: 100%;
        padding: 0.8rem;
        border: 1px solid #ddd;
        border-radius: 5px;
        font-size: 1rem;
        font-family: inherit;
        resize: vertical;
    }
    
    textarea:focus {
        outline: none;
        border-color: #3498db;
        box-shadow: 0 0 0 3px rgba(52, 152, 219, 0.1);
    }
    
    .form-group small {
        color: #666;
        font-size: 0.85rem;
        margin-top: 0.25rem;
        display: block;
    }
    
    /* File Upload Styles */
    .file-upload-container {
        position: relative;
        width: 100%;
    }
    
    .file-upload-wrapper {
        border: 2px dashed #3498db;
        border-radius: 8px;
        padding: 2rem;
        text-align: center;
        background: #f8f9fa;
        transition: all 0.3s ease;
        cursor: pointer;
    }
    
    .file-upload-wrapper:hover {
        background: #e8f4f8;
        border-color: #2980b9;
    }
    
    .file-upload-wrapper.dragover {
        background: #d4edda;
        border-color: #27ae60;
    }
    
    .file-upload-input {
        display: none;
    }
    
    .file-upload-label {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 1rem;
        cursor: pointer;
    }
    
    .upload-icon {
        font-size: 3rem;
        color: #3498db;
    }
    
    .upload-text {
        color: #2c3e50;
        font-weight: 600;
        font-size: 1.1rem;
    }
    
    .upload-hint {
        color: #666;
        font-size: 0.9rem;
    }
    
    .file-selected {
        margin-top: 1rem;
        padding: 1rem;
        background: white;
        border-radius: 5px;
        border: 1px solid #ddd;
        display: flex;
        align-items: center;
        justify-content: space-between;
    }
    
    .file-info {
        display: flex;
        align-items: center;
        gap: 0.5rem;
    }
    
    .file-name {
        font-weight: 600;
        color: #2c3e50;
    }
    
    .file-size {
        color: #666;
        font-size: 0.9rem;
    }
    
    .remove-file {
        background: #e74c3c;
        color: white;
        border: none;
        padding: 0.5rem 1rem;
        border-radius: 5px;
        cursor: pointer;
        font-size: 0.9rem;
        transition: background 0.3s;
    }
    
    .remove-file:hover {
        background: #c0392b;
    }
    
    .upload-progress {
        margin-top: 1rem;
        width: 100%;
    }
    
    .progress-bar {
        width: 100%;
        height: 25px;
        background: #f0f0f0;
        border-radius: 12px;
        overflow: hidden;
        box-shadow: inset 0 2px 4px rgba(0,0,0,0.1);
    }
    
    .progress-fill {
        height: 100%;
        background: linear-gradient(90deg, #3498db, #2ecc71);
        transition: width 0.3s ease;
        display: flex;
        align-items: center;
        justify-content: center;
        color: white;
        font-size: 0.85rem;
        font-weight: bold;
    }
    
    .empty-state {
        text-align: center;
        padding: 3rem;
        color: #666;
    }
    
    .empty-icon {
        font-size: 4rem;
        margin-bottom: 1rem;
    }
`;
document.head.appendChild(style);