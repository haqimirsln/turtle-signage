-- Create database
CREATE DATABASE IF NOT EXISTS turtle_tracking;
USE turtle_tracking;

-- Create turtle_data table
CREATE TABLE turtle_data (
    id INT AUTO_INCREMENT PRIMARY KEY,
    species ENUM('Green Turtle', 'Hawksbill Turtle') NOT NULL,
    year INT NOT NULL,
    nesting_count INT DEFAULT 0,
    eggs_count INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY unique_species_year (species, year)
);

-- Create videos table for video management
CREATE TABLE videos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    filename VARCHAR(255) NOT NULL,
    caption TEXT,
    display_order INT DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Insert sample data for turtle_data
INSERT INTO turtle_data (species, year, nesting_count, eggs_count) VALUES
-- Green Turtle data
('Green Turtle', 2023, 1950, 97500),
('Green Turtle', 2022, 2200, 110000),
('Green Turtle', 2021, 1800, 90000),
('Green Turtle', 2020, 1600, 80000),
('Green Turtle', 2019, 1500, 75000),
('Green Turtle', 2018, 750, 37500),
('Green Turtle', 2017, 1000, 50000),
('Green Turtle', 2016, 1500, 75000),
('Green Turtle', 2015, 750, 37500),
('Green Turtle', 2014, 700, 35000),
('Green Turtle', 2013, 1000, 50000),
('Green Turtle', 2012, 600, 30000),
('Green Turtle', 2011, 550, 27500),
('Green Turtle', 2010, 700, 35000),
('Green Turtle', 2009, 450, 22500),
('Green Turtle', 2008, 400, 20000),
('Green Turtle', 2007, 350, 17500),
('Green Turtle', 2006, 350, 17500),
('Green Turtle', 2005, 300, 15000),
('Green Turtle', 2004, 500, 25000),
('Green Turtle', 2003, 250, 12500),
('Green Turtle', 2002, 400, 20000),
('Green Turtle', 2001, 450, 22500),
('Green Turtle', 2000, 300, 15000),
('Green Turtle', 1999, 750, 37500),
('Green Turtle', 1998, 500, 25000),
('Green Turtle', 1997, 500, 25000),
('Green Turtle', 1996, 550, 27500),
('Green Turtle', 1995, 600, 30000),
('Green Turtle', 1994, 350, 17500),
('Green Turtle', 1993, 700, 35000),

-- Hawksbill Turtle data
('Hawksbill Turtle', 2023, 180, 9000),
('Hawksbill Turtle', 2022, 160, 8000),
('Hawksbill Turtle', 2021, 150, 7500),
('Hawksbill Turtle', 2020, 140, 7000),
('Hawksbill Turtle', 2019, 130, 6500),
('Hawksbill Turtle', 2018, 50, 2500),
('Hawksbill Turtle', 2017, 80, 4000),
('Hawksbill Turtle', 2016, 100, 5000),
('Hawksbill Turtle', 2015, 45, 2250),
('Hawksbill Turtle', 2014, 40, 2000),
('Hawksbill Turtle', 2013, 60, 3000),
('Hawksbill Turtle', 2012, 35, 1750),
('Hawksbill Turtle', 2011, 30, 1500),
('Hawksbill Turtle', 2010, 40, 2000),
('Hawksbill Turtle', 2009, 25, 1250),
('Hawksbill Turtle', 2008, 20, 1000),
('Hawksbill Turtle', 2007, 18, 900),
('Hawksbill Turtle', 2006, 18, 900),
('Hawksbill Turtle', 2005, 15, 750),
('Hawksbill Turtle', 2004, 25, 1250),
('Hawksbill Turtle', 2003, 12, 600),
('Hawksbill Turtle', 2002, 20, 1000),
('Hawksbill Turtle', 2001, 22, 1100),
('Hawksbill Turtle', 2000, 15, 750),
('Hawksbill Turtle', 1999, 38, 1900),
('Hawksbill Turtle', 1998, 25, 1250),
('Hawksbill Turtle', 1997, 25, 1250),
('Hawksbill Turtle', 1996, 28, 1400),
('Hawksbill Turtle', 1995, 30, 1500),
('Hawksbill Turtle', 1994, 18, 900),
('Hawksbill Turtle', 1993, 35, 1750);

-- Insert sample videos (update filenames to match your actual video files)
INSERT INTO videos (title, filename, caption, display_order, is_active) VALUES
('Sea Turtle Conservation', 'turtle1.mp4', 'Learn about our sea turtle conservation efforts', 1, TRUE),
('Nesting Season 2024', 'turtle2.mp4', 'Watch turtles during nesting season', 2, TRUE),
('Marine Life Protection', 'turtle3.mp4', 'Protecting marine habitats for future generations', 3, TRUE);

-- Verify data insertion
SELECT 
    species,
    COUNT(*) as records,
    SUM(nesting_count) as total_nesting,
    SUM(eggs_count) as total_eggs
FROM turtle_data 
GROUP BY species;

SELECT * FROM videos ORDER BY display_order;