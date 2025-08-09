// Image Upload Configuration for LUXE
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Create uploads directory if it doesn't exist
const uploadsDir = path.join(__dirname, '..', 'uploads');
const imagesDir = path.join(uploadsDir, 'images');
const collectionsDir = path.join(imagesDir, 'collections');
const productsDir = path.join(imagesDir, 'products');

// Ensure directories exist
[uploadsDir, imagesDir, collectionsDir, productsDir].forEach(dir => {
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
        console.log(`📁 Created directory: ${dir}`);
    }
});

// Storage configuration
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        // Determine upload path based on the upload type
        const uploadType = req.body.uploadType || req.query.uploadType || 'collections';
        
        let uploadPath;
        switch (uploadType) {
            case 'products':
                uploadPath = productsDir;
                break;
            case 'collections':
            default:
                uploadPath = collectionsDir;
                break;
        }
        
        cb(null, uploadPath);
    },
    filename: function (req, file, cb) {
        // Generate unique filename
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        const fileExtension = path.extname(file.originalname).toLowerCase();
        const uploadType = req.body.uploadType || req.query.uploadType || 'collections';
        
        const filename = `${uploadType}-${uniqueSuffix}${fileExtension}`;
        cb(null, filename);
    }
});

// File filter for images only
const fileFilter = (req, file, cb) => {
    // Check if file is an image
    if (file.mimetype.startsWith('image/')) {
        // Allowed image types
        const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
        
        if (allowedTypes.includes(file.mimetype)) {
            cb(null, true);
        } else {
            cb(new Error('Invalid file type. Only JPEG, PNG, GIF, and WebP images are allowed.'), false);
        }
    } else {
        cb(new Error('File must be an image.'), false);
    }
};

// Multer configuration
const upload = multer({
    storage: storage,
    fileFilter: fileFilter,
    limits: {
        fileSize: 5 * 1024 * 1024, // 5MB limit
        files: 10 // Maximum 10 files at once
    }
});

// Error handling middleware
const handleMulterError = (error, req, res, next) => {
    if (error instanceof multer.MulterError) {
        switch (error.code) {
            case 'LIMIT_FILE_SIZE':
                return res.status(400).json({
                    status: 'error',
                    message: 'File too large. Maximum size is 5MB.'
                });
            case 'LIMIT_FILE_COUNT':
                return res.status(400).json({
                    status: 'error',
                    message: 'Too many files. Maximum 10 files allowed.'
                });
            case 'LIMIT_UNEXPECTED_FILE':
                return res.status(400).json({
                    status: 'error',
                    message: 'Unexpected field name.'
                });
            default:
                return res.status(400).json({
                    status: 'error',
                    message: error.message
                });
        }
    } else if (error) {
        return res.status(400).json({
            status: 'error',
            message: error.message
        });
    }
    next();
};

// Helper function to delete uploaded files
const deleteUploadedFile = (filePath) => {
    try {
        if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
            console.log(`🗑️  Deleted file: ${filePath}`);
            return true;
        }
        return false;
    } catch (error) {
        console.error('Error deleting file:', error);
        return false;
    }
};

// Helper function to get file URL
const getFileUrl = (filename, uploadType = 'collections') => {
    if (!filename) return null;
    
    // If it's already a full URL, return as is
    if (filename.startsWith('http://') || filename.startsWith('https://')) {
        return filename;
    }
    
    // Return local file URL
    return `/uploads/images/${uploadType}/${filename}`;
};

// Helper function to get file path
const getFilePath = (filename, uploadType = 'collections') => {
    if (!filename) return null;
    
    const baseDir = uploadType === 'products' ? productsDir : collectionsDir;
    return path.join(baseDir, filename);
};

// Helper function to validate image dimensions (optional)
const validateImageDimensions = async (filePath, minWidth = 300, minHeight = 300) => {
    try {
        // This would require an image processing library like sharp
        // For now, we'll skip dimension validation
        return true;
    } catch (error) {
        console.error('Error validating image dimensions:', error);
        return false;
    }
};

// Helper function to create thumbnail (optional for future enhancement)
const createThumbnail = async (originalPath, thumbnailPath, width = 300, height = 300) => {
    try {
        // This would require an image processing library like sharp
        // For now, we'll skip thumbnail creation
        return originalPath;
    } catch (error) {
        console.error('Error creating thumbnail:', error);
        return originalPath;
    }
};

module.exports = {
    upload,
    handleMulterError,
    deleteUploadedFile,
    getFileUrl,
    getFilePath,
    validateImageDimensions,
    createThumbnail,
    uploadsDir,
    imagesDir,
    collectionsDir,
    productsDir
};

