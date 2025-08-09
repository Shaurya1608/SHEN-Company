// LUXE Clothing Brand - Backend Server with Database
const express = require('express');
const path = require('path');
const cookieParser = require('cookie-parser');
const { connectDB, initializeData } = require('./config/database');

// Models
const Collection = require('./models/Collection');
const Newsletter = require('./models/Newsletter');
const Contact = require('./models/Contact');
const Cart = require('./models/Cart');
const User = require('./models/User');
const Settings = require('./models/Settings');

// JWT utilities
const { 
    generateTokenPair, 
    authMiddleware, 
    requirePermission, 
    requireAdmin,
    getCookieOptions 
} = require('./utils/jwt');

// Email service
const emailService = require('./utils/emailService');

// Upload configuration
const { 
    upload, 
    handleMulterError, 
    deleteUploadedFile, 
    getFileUrl, 
    getFilePath 
} = require('./utils/uploadConfig');

// Initialize Express app
const app = express();
const PORT = 5000;

// Database connection
let dbConnected = false;

// Connect to database
connectDB().then(async (connection) => {
    if (connection) {
        dbConnected = true;
        await initializeData();
        
        // Create default admin user
        await User.createDefaultAdmin();
        
        console.log('🎉 Database integration complete!');
    } else {
        console.log('⚠️  Running in fallback mode without database');
    }
});

// Basic middleware
app.use(express.json());
app.use(cookieParser());
app.use(express.static('.'));

// Serve uploaded images
app.use('/uploads', express.static('uploads'));

// API Routes
console.log('🚀 Setting up API routes...');

// Health check endpoint
app.get('/api/health', (req, res) => {
    res.json({
        status: 'success',
        message: 'LUXE Backend Server is running!',
        timestamp: new Date().toISOString(),
        database: dbConnected ? 'connected' : 'disconnected'
    });
});

// Authentication Routes
console.log('🔐 Setting up authentication routes...');

// Login endpoint
app.post('/api/auth/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        
        if (!email || !password) {
            return res.status(400).json({
                status: 'error',
                message: 'Email and password are required'
            });
        }
        
        if (!dbConnected) {
            // Fallback authentication for development
            if (email === 'admin@luxe.com' && password === 'admin123') {
                const fallbackUser = {
                    _id: 'fallback-admin',
                    email: 'admin@luxe.com',
                    name: 'Administrator',
                    role: 'admin',
                    permissions: ['collections', 'products', 'newsletter', 'messages', 'settings']
                };
                
                const tokens = generateTokenPair(fallbackUser);
                
                // Set cookie
                res.cookie('accessToken', tokens.accessToken, getCookieOptions());
                
                return res.json({
                    status: 'success',
                    message: 'Login successful',
                    data: {
                        user: fallbackUser,
                        tokens
                    }
                });
            } else {
                return res.status(401).json({
                    status: 'error',
                    message: 'Invalid credentials'
                });
            }
        }
        
        // Database authentication
        const authResult = await User.getAuthenticated(email, password);
        
        if (!authResult.success) {
            const messages = {
                [User.failedLogin.NOT_FOUND]: 'Invalid credentials',
                [User.failedLogin.PASSWORD_INCORRECT]: 'Invalid credentials',
                [User.failedLogin.MAX_ATTEMPTS]: 'Account locked due to too many failed attempts',
                [User.failedLogin.ACCOUNT_LOCKED]: 'Account is temporarily locked',
                [User.failedLogin.ACCOUNT_INACTIVE]: 'Account is inactive'
            };
            
            return res.status(401).json({
                status: 'error',
                message: messages[authResult.reason] || 'Authentication failed'
            });
        }
        
        const tokens = generateTokenPair(authResult.user);
        
        // Set secure cookie
        res.cookie('accessToken', tokens.accessToken, getCookieOptions());
        
        // Remove sensitive data
        const userResponse = {
            id: authResult.user._id,
            email: authResult.user.email,
            name: authResult.user.name,
            role: authResult.user.role,
            permissions: authResult.user.permissions,
            lastLogin: authResult.user.lastLogin
        };
        
        res.json({
            status: 'success',
            message: 'Login successful',
            data: {
                user: userResponse,
                tokens
            }
        });
        
    } catch (error) {
        console.error('❌ Login error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Internal server error'
        });
    }
});

// Logout endpoint
app.post('/api/auth/logout', authMiddleware, (req, res) => {
    // Clear cookie
    res.clearCookie('accessToken');
    
    res.json({
        status: 'success',
        message: 'Logout successful'
    });
});

// Get current user endpoint
app.get('/api/auth/me', authMiddleware, async (req, res) => {
    try {
        if (!dbConnected) {
            // Fallback user data
            return res.json({
                status: 'success',
                data: {
                    id: req.user.id,
                    email: req.user.email,
                    name: req.user.name,
                    role: req.user.role,
                    permissions: req.user.permissions
                }
            });
        }
        
        const user = await User.findById(req.user.id).select('-password');
        
        if (!user) {
            return res.status(404).json({
                status: 'error',
                message: 'User not found'
            });
        }
        
        res.json({
            status: 'success',
            data: user
        });
        
    } catch (error) {
        console.error('❌ Get user error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Failed to get user information'
        });
    }
});

// Refresh token endpoint
app.post('/api/auth/refresh', async (req, res) => {
    try {
        const { refreshToken } = req.body;
        
        if (!refreshToken) {
            return res.status(400).json({
                status: 'error',
                message: 'Refresh token is required'
            });
        }
        
        // Verify refresh token and generate new access token
        const { verifyToken } = require('./utils/jwt');
        const decoded = verifyToken(refreshToken);
        
        let user;
        if (dbConnected) {
            user = await User.findById(decoded.id);
            if (!user || !user.isActive) {
                return res.status(401).json({
                    status: 'error',
                    message: 'Invalid refresh token'
                });
            }
        } else {
            // Fallback user
            user = {
                _id: decoded.id,
                email: decoded.email,
                name: 'Administrator',
                role: 'admin',
                permissions: ['collections', 'products', 'newsletter', 'messages', 'settings']
            };
        }
        
        const tokens = generateTokenPair(user);
        
        // Set new cookie
        res.cookie('accessToken', tokens.accessToken, getCookieOptions());
        
        res.json({
            status: 'success',
            message: 'Token refreshed successfully',
            data: { tokens }
        });
        
    } catch (error) {
        console.error('❌ Token refresh error:', error);
        res.status(401).json({
            status: 'error',
            message: 'Invalid refresh token'
        });
    }
});

// Change password endpoint
app.post('/api/auth/change-password', authMiddleware, async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;
        
        if (!currentPassword || !newPassword) {
            return res.status(400).json({
                status: 'error',
                message: 'Current password and new password are required'
            });
        }
        
        if (newPassword.length < 6) {
            return res.status(400).json({
                status: 'error',
                message: 'New password must be at least 6 characters long'
            });
        }
        
        if (!dbConnected) {
            return res.status(400).json({
                status: 'error',
                message: 'Password change not available in fallback mode'
            });
        }
        
        const user = await User.findById(req.user.id).select('+password');
        
        if (!user) {
            return res.status(404).json({
                status: 'error',
                message: 'User not found'
            });
        }
        
        // Verify current password
        const isCurrentPasswordValid = await user.comparePassword(currentPassword);
        
        if (!isCurrentPasswordValid) {
            return res.status(400).json({
                status: 'error',
                message: 'Current password is incorrect'
            });
        }
        
        // Update password
        user.password = newPassword;
        await user.save();
        
        res.json({
            status: 'success',
            message: 'Password changed successfully'
        });
        
    } catch (error) {
        console.error('❌ Change password error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Failed to change password'
        });
    }
});

// Collections API endpoint with advanced features
app.get('/api/collections', async (req, res) => {
    try {
        const { 
            category, 
            featured, 
            search, 
            sort = 'createdAt', 
            order = 'desc',
            page = 1,
            limit = 10
        } = req.query;
        
        let collections;
        
        if (dbConnected) {
            // Build query object
            let query = {};
            
            // Filter by category
            if (category) {
                query.category = category;
            }
            
            // Filter by featured status
            if (featured !== undefined) {
                query.featured = featured === 'true';
            }
            
            // Search in name and description
            if (search) {
                query.$or = [
                    { name: { $regex: search, $options: 'i' } },
                    { description: { $regex: search, $options: 'i' } }
                ];
            }
            
            // Build sort object
            const sortOrder = order === 'desc' ? -1 : 1;
            const sortObj = {};
            sortObj[sort] = sortOrder;
            
            // Calculate pagination
            const skip = (parseInt(page) - 1) * parseInt(limit);
            
            // Execute query with pagination
            collections = await Collection
                .find(query)
                .sort(sortObj)
                .skip(skip)
                .limit(parseInt(limit));
                
            // Get total count for pagination info
            const total = await Collection.countDocuments(query);
            const totalPages = Math.ceil(total / parseInt(limit));
            
            return res.json({
                status: 'success',
                data: collections,
                pagination: {
                    currentPage: parseInt(page),
                    totalPages,
                    totalItems: total,
                    itemsPerPage: parseInt(limit),
                    hasNext: parseInt(page) < totalPages,
                    hasPrev: parseInt(page) > 1
                },
                filters: { category, featured, search },
                source: 'database'
            });
        } else {
            // Fallback data if database not connected
            collections = [
                {
                    id: 1,
                    name: "SPRING ESSENTIALS",
                    description: "Fresh starts, bold statements",
                    price: "From $89",
                    image: "https://images.unsplash.com/photo-1558769132-cb1aea458c5e?w=800",
                    category: "seasonal"
                },
                {
                    id: 2,
                    name: "URBAN STREETWEAR", 
                    description: "City vibes, comfort first",
                    price: "From $129",
                    image: "https://images.unsplash.com/photo-1434389677669-e08b4cac3105?w=800",
                    category: "streetwear"
                },
                {
                    id: 3,
                    name: "FORMAL ELEGANCE",
                    description: "Sophistication redefined", 
                    price: "From $199",
                    image: "https://images.unsplash.com/photo-1445205170230-053b83016050?w=800",
                    category: "formal"
                },
                {
                    id: 4,
                    name: "SUMMER BREEZE",
                    description: "Light, airy, effortless",
                    price: "From $69", 
                    image: "https://images.unsplash.com/photo-1428790031246-698d71b6fe46?w=800",
                    category: "seasonal"
                },
                {
                    id: 5,
                    name: "DENIM CLASSICS",
                    description: "Timeless, versatile, iconic",
                    price: "From $149",
                    image: "https://images.unsplash.com/photo-1566479179817-c5e05dca95c8?w=800", 
                    category: "denim"
                },
                {
                    id: 6,
                    name: "ACTIVEWEAR",
                    description: "Performance meets style",
                    price: "From $89",
                    image: "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=800",
                    category: "activewear"
                }
            ];

            return res.json({
                status: 'success',
                data: collections,
                source: 'fallback',
                total: collections.length
            });
        }
        
    } catch (error) {
        console.error('❌ Error fetching collections:', error);
        res.status(500).json({
            status: 'error',
            message: 'Failed to fetch collections'
        });
    }
});

// Get single collection by ID
app.get('/api/collections/:id', async (req, res) => {
    try {
        const { id } = req.params;
        
        if (dbConnected) {
            const collection = await Collection.findById(id);
            if (!collection) {
                return res.status(404).json({
                    status: 'error',
                    message: 'Collection not found'
                });
            }
            
            res.json({
                status: 'success',
                data: collection
            });
        } else {
            // Fallback data for specific collection
            const mockCollection = {
                id: id,
                name: "SPRING ESSENTIALS",
                description: "Fresh starts, bold statements",
                price: "From $89",
                image: "https://images.unsplash.com/photo-1558769132-cb1aea458c5e?w=800",
                category: "seasonal",
                products: [
                    { id: 1, name: "Cotton Tee", price: 89, image: "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=400" },
                    { id: 2, name: "Linen Shirt", price: 129, image: "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?w=400" }
                ]
            };
            
            res.json({
                status: 'success',
                data: mockCollection,
                source: 'fallback'
            });
        }
        
    } catch (error) {
        console.error('❌ Error fetching collection:', error);
        res.status(500).json({
            status: 'error',
            message: 'Failed to fetch collection'
        });
    }
});

// Create new collection
app.post('/api/collections', async (req, res) => {
    try {
        const { name, description, price, image, category, featured = false, products = [] } = req.body;
        
        // Validation
        if (!name || !description || !price || !image || !category) {
            return res.status(400).json({
                status: 'error',
                message: 'Name, description, price, image, and category are required'
            });
        }

        if (dbConnected) {
            const newCollection = new Collection({
                name,
                description,
                price,
                image,
                category,
                featured,
                products
            });
            
            await newCollection.save();
            console.log(`✅ New collection created: ${name}`);
            
            res.status(201).json({
                status: 'success',
                message: 'Collection created successfully',
                data: newCollection
            });
        } else {
            // Fallback response
            const mockCollection = {
                id: Date.now(),
                name,
                description,
                price,
                image,
                category,
                featured,
                products,
                createdAt: new Date()
            };
            
            console.log(`✅ Collection created (fallback): ${name}`);
            res.status(201).json({
                status: 'success',
                message: 'Collection created successfully (fallback mode)',
                data: mockCollection
            });
        }
        
    } catch (error) {
        console.error('❌ Error creating collection:', error);
        res.status(500).json({
            status: 'error',
            message: 'Failed to create collection'
        });
    }
});

// Update existing collection
app.put('/api/collections/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const updates = req.body;
        
        if (dbConnected) {
            const collection = await Collection.findByIdAndUpdate(
                id,
                updates,
                { new: true, runValidators: true }
            );
            
            if (!collection) {
                return res.status(404).json({
                    status: 'error',
                    message: 'Collection not found'
                });
            }
            
            console.log(`✅ Collection updated: ${collection.name}`);
            res.json({
                status: 'success',
                message: 'Collection updated successfully',
                data: collection
            });
        } else {
            // Fallback response
            console.log(`✅ Collection updated (fallback): ${id}`);
            res.json({
                status: 'success',
                message: 'Collection updated successfully (fallback mode)',
                data: { id, ...updates, updatedAt: new Date() }
            });
        }
        
    } catch (error) {
        console.error('❌ Error updating collection:', error);
        res.status(500).json({
            status: 'error',
            message: 'Failed to update collection'
        });
    }
});

// Delete collection
app.delete('/api/collections/:id', async (req, res) => {
    try {
        const { id } = req.params;
        
        if (dbConnected) {
            const collection = await Collection.findByIdAndDelete(id);
            
            if (!collection) {
                return res.status(404).json({
                    status: 'error',
                    message: 'Collection not found'
                });
            }
            
            console.log(`🗑️ Collection deleted: ${collection.name}`);
            res.json({
                status: 'success',
                message: 'Collection deleted successfully',
                data: { id: collection._id, name: collection.name }
            });
        } else {
            // Fallback response
            console.log(`🗑️ Collection deleted (fallback): ${id}`);
            res.json({
                status: 'success',
                message: 'Collection deleted successfully (fallback mode)',
                data: { id }
            });
        }
        
    } catch (error) {
        console.error('❌ Error deleting collection:', error);
        res.status(500).json({
            status: 'error',
            message: 'Failed to delete collection'
        });
    }
});

// Add product to collection
app.post('/api/collections/:id/products', async (req, res) => {
    try {
        const { id } = req.params;
        const { name, price, image, sizes = [], colors = [], inStock = true } = req.body;
        
        if (!name || !price || !image) {
            return res.status(400).json({
                status: 'error',
                message: 'Product name, price, and image are required'
            });
        }

        if (dbConnected) {
            const collection = await Collection.findById(id);
            if (!collection) {
                return res.status(404).json({
                    status: 'error',
                    message: 'Collection not found'
                });
            }
            
            const newProduct = { name, price, image, sizes, colors, inStock };
            collection.products.push(newProduct);
            await collection.save();
            
            console.log(`✅ Product added to ${collection.name}: ${name}`);
            res.status(201).json({
                status: 'success',
                message: 'Product added to collection successfully',
                data: collection
            });
        } else {
            // Fallback response
            const newProduct = { id: Date.now(), name, price, image, sizes, colors, inStock };
            console.log(`✅ Product added (fallback): ${name}`);
            res.status(201).json({
                status: 'success',
                message: 'Product added successfully (fallback mode)',
                data: newProduct
            });
        }
        
    } catch (error) {
        console.error('❌ Error adding product:', error);
        res.status(500).json({
            status: 'error',
            message: 'Failed to add product'
        });
    }
});

// Remove product from collection
app.delete('/api/collections/:id/products/:productId', async (req, res) => {
    try {
        const { id, productId } = req.params;
        
        if (dbConnected) {
            const collection = await Collection.findById(id);
            if (!collection) {
                return res.status(404).json({
                    status: 'error',
                    message: 'Collection not found'
                });
            }
            
            const productIndex = collection.products.findIndex(p => p._id.toString() === productId);
            if (productIndex === -1) {
                return res.status(404).json({
                    status: 'error',
                    message: 'Product not found'
                });
            }
            
            const removedProduct = collection.products[productIndex];
            collection.products.splice(productIndex, 1);
            await collection.save();
            
            console.log(`🗑️ Product removed from ${collection.name}: ${removedProduct.name}`);
            res.json({
                status: 'success',
                message: 'Product removed successfully',
                data: { productId, name: removedProduct.name }
            });
        } else {
            // Fallback response
            console.log(`🗑️ Product removed (fallback): ${productId}`);
            res.json({
                status: 'success',
                message: 'Product removed successfully (fallback mode)',
                data: { productId }
            });
        }
        
    } catch (error) {
        console.error('❌ Error removing product:', error);
        res.status(500).json({
            status: 'error',
            message: 'Failed to remove product'
        });
    }
});

// Newsletter subscription
app.post('/api/newsletter', async (req, res) => {
    try {
        const { email } = req.body;
        
        if (!email) {
            return res.status(400).json({
                status: 'error',
                message: 'Email is required'
            });
        }

        // Validate email format
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return res.status(400).json({
                status: 'error',
                message: 'Please provide a valid email address'
            });
        }

        let isNewSubscriber = true;

        if (dbConnected) {
            // Save to database
            const subscription = new Newsletter({ email });
            await subscription.save();
            console.log(`📧 Newsletter signup saved to DB: ${email}`);
        } else {
            // Just log if no database
            console.log(`📧 Newsletter signup (fallback): ${email}`);
        }
        
        // Send welcome email (non-blocking)
        if (isNewSubscriber) {
            emailService.sendNewsletterWelcome(email).then(result => {
                console.log('📧 Newsletter welcome email:', result.success ? '✅ Sent' : '❌ Failed');
                if (result.previewUrl) {
                    console.log('🔗 Welcome email preview:', result.previewUrl);
                }
            }).catch(error => {
                console.error('❌ Newsletter welcome email error:', error);
            });
        }
        
        res.json({
            status: 'success',
            message: 'Successfully subscribed to newsletter! Check your email for a welcome message.',
            data: { email, timestamp: new Date().toISOString() }
        });
        
    } catch (error) {
        if (error.code === 11000) {
            // Duplicate email
            res.json({
                status: 'success',
                message: 'You are already subscribed to our newsletter!',
                data: { email, alreadySubscribed: true }
            });
        } else {
            console.error('❌ Newsletter error:', error);
            res.status(500).json({
                status: 'error',
                message: 'Failed to subscribe. Please try again.'
            });
        }
    }
});

// Contact form with email integration
app.post('/api/contact', async (req, res) => {
    try {
        const { name, email, message, subject = 'General Inquiry' } = req.body;
        
        if (!name || !email || !message) {
            return res.status(400).json({
                status: 'error',
                message: 'Name, email, and message are required'
            });
        }

        // Validate email format
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return res.status(400).json({
                status: 'error',
                message: 'Please provide a valid email address'
            });
        }

        const contactData = { name, email, message, subject };
        let savedContact = null;

        if (dbConnected) {
            // Save to database
            const contact = new Contact(contactData);
            savedContact = await contact.save();
            console.log(`📬 Contact form saved to DB: ${name} - ${email}`);
        } else {
            // Just log if no database
            console.log(`📬 Contact form (fallback): ${name} - ${email}`);
        }
        
        // Send email notifications (non-blocking)
        Promise.all([
            emailService.sendContactNotification(contactData),
            emailService.sendContactConfirmation(contactData)
        ]).then(([adminResult, customerResult]) => {
            console.log('📧 Email results:');
            console.log('Admin notification:', adminResult.success ? '✅ Sent' : '❌ Failed');
            console.log('Customer confirmation:', customerResult.success ? '✅ Sent' : '❌ Failed');
            
            // Log preview URLs for development
            if (adminResult.previewUrl) {
                console.log('🔗 Admin email preview:', adminResult.previewUrl);
            }
            if (customerResult.previewUrl) {
                console.log('🔗 Customer email preview:', customerResult.previewUrl);
            }
        }).catch(error => {
            console.error('❌ Email sending error:', error);
        });
        
        res.json({
            status: 'success',
            message: 'Message sent successfully! We\'ll get back to you soon.',
            data: { 
                id: savedContact ? savedContact._id : null,
                name, 
                email, 
                subject,
                timestamp: new Date().toISOString()
            }
        });
        
    } catch (error) {
        console.error('❌ Contact error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Failed to send message. Please try again.'
        });
    }
});

// Get all contact messages (protected route)
app.get('/api/contact', authMiddleware, async (req, res) => {
    try {
        const { 
            status,
            search,
            sort = 'receivedAt',
            order = 'desc',
            page = 1,
            limit = 10
        } = req.query;

        if (!dbConnected) {
            return res.json({
                status: 'success',
                message: 'Contact messages not available in fallback mode',
                data: [],
                pagination: {
                    currentPage: 1,
                    totalPages: 1,
                    totalItems: 0
                }
            });
        }

        let query = {};
        if (status) {
            query.status = status;
        }
        if (search) {
            query.$or = [
                { name: { $regex: search, $options: 'i' } },
                { email: { $regex: search, $options: 'i' } },
                { subject: { $regex: search, $options: 'i' } },
                { message: { $regex: search, $options: 'i' } }
            ];
        }

        const sortOrder = order === 'desc' ? -1 : 1;
        const sortObj = {};
        sortObj[sort] = sortOrder;

        const skip = (parseInt(page) - 1) * parseInt(limit);

        const contacts = await Contact
            .find(query)
            .sort(sortObj)
            .skip(skip)
            .limit(parseInt(limit));

        const total = await Contact.countDocuments(query);
        const totalPages = Math.ceil(total / parseInt(limit));

        res.json({
            status: 'success',
            data: contacts,
            pagination: {
                currentPage: parseInt(page),
                totalPages,
                totalItems: total,
                itemsPerPage: parseInt(limit),
                hasNext: parseInt(page) < totalPages,
                hasPrev: parseInt(page) > 1
            },
            filters: { status, search }
        });

    } catch (error) {
        console.error('❌ Get contacts error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Failed to fetch contact messages'
        });
    }
});

// Update contact message status
app.put('/api/contact/:id', authMiddleware, async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        if (!['pending', 'replied', 'closed'].includes(status)) {
            return res.status(400).json({
                status: 'error',
                message: 'Invalid status. Must be pending, replied, or closed'
            });
        }

        if (!dbConnected) {
            return res.status(400).json({
                status: 'error',
                message: 'Contact management not available in fallback mode'
            });
        }

        const contact = await Contact.findByIdAndUpdate(
            id,
            { status },
            { new: true }
        );

        if (!contact) {
            return res.status(404).json({
                status: 'error',
                message: 'Contact message not found'
            });
        }

        res.json({
            status: 'success',
            message: 'Contact status updated successfully',
            data: contact
        });

    } catch (error) {
        console.error('❌ Update contact error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Failed to update contact status'
        });
    }
});

// Delete contact message
app.delete('/api/contact/:id', authMiddleware, async (req, res) => {
    try {
        const { id } = req.params;

        if (!dbConnected) {
            return res.status(400).json({
                status: 'error',
                message: 'Contact management not available in fallback mode'
            });
        }

        const contact = await Contact.findByIdAndDelete(id);

        if (!contact) {
            return res.status(404).json({
                status: 'error',
                message: 'Contact message not found'
            });
        }

        res.json({
            status: 'success',
            message: 'Contact message deleted successfully'
        });

    } catch (error) {
        console.error('❌ Delete contact error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Failed to delete contact message'
        });
    }
});

// Get contact messages count
app.get('/api/contact/count', authMiddleware, async (req, res) => {
    try {
        if (!dbConnected) {
            return res.json({
                status: 'success',
                count: 0,
                source: 'fallback'
            });
        }

        const count = await Contact.countDocuments();
        
        res.json({
            status: 'success',
            count,
            source: 'database'
        });
    } catch (error) {
        console.error('❌ Error getting contact count:', error);
        res.status(500).json({
            status: 'error',
            message: 'Failed to get contact count',
            count: 0
        });
    }
});

// Get newsletter subscribers count
app.get('/api/newsletter/count', authMiddleware, async (req, res) => {
    try {
        if (!dbConnected) {
            return res.json({
                status: 'success',
                count: 0,
                source: 'fallback'
            });
        }

        const count = await Newsletter.countDocuments();
        
        res.json({
            status: 'success',
            count,
            source: 'database'
        });
    } catch (error) {
        console.error('❌ Error getting newsletter count:', error);
        res.status(500).json({
            status: 'error',
            message: 'Failed to get newsletter count',
            count: 0
        });
    }
});

// Settings API endpoints
// Get settings
app.get('/api/settings', authMiddleware, async (req, res) => {
    try {
        if (!dbConnected) {
            return res.json({
                status: 'success',
                data: {
                    siteName: 'LUXE',
                    adminEmail: 'admin@luxe.com',
                    siteDescription: 'Premium Fashion for the Modern World',
                    maintenanceMode: false,
                    enableNewsletter: true,
                    enableContactForm: true,
                    source: 'fallback'
                }
            });
        }

        const settings = await Settings.getSettings();
        
        res.json({
            status: 'success',
            data: settings,
            source: 'database'
        });
        
    } catch (error) {
        console.error('❌ Get settings error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Failed to retrieve settings'
        });
    }
});

// Update settings
app.put('/api/settings', authMiddleware, async (req, res) => {
    try {
        if (!dbConnected) {
            return res.status(400).json({
                status: 'error',
                message: 'Settings update not available in fallback mode'
            });
        }

        const settings = await Settings.updateSettings(req.body);
        
        console.log(`⚙️ Settings updated by admin`);
        
        res.json({
            status: 'success',
            message: 'Settings updated successfully',
            data: settings
        });
        
    } catch (error) {
        console.error('❌ Update settings error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Failed to update settings'
        });
    }
});

// Reset settings to defaults
app.post('/api/settings/reset', authMiddleware, async (req, res) => {
    try {
        if (!dbConnected) {
            return res.status(400).json({
                status: 'error',
                message: 'Settings reset not available in fallback mode'
            });
        }

        await Settings.deleteMany({}); // Delete all settings
        const defaultSettings = await Settings.getSettings(); // This will create new defaults
        
        console.log(`⚙️ Settings reset to defaults by admin`);
        
        res.json({
            status: 'success',
            message: 'Settings reset to defaults successfully',
            data: defaultSettings
        });
        
    } catch (error) {
        console.error('❌ Reset settings error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Failed to reset settings'
        });
    }
});

// Public settings endpoint (no authentication required)
app.get('/api/settings/public', async (req, res) => {
    try {
        if (!dbConnected) {
            // Return default settings when database not connected
            return res.json({
                status: 'success',
                data: {
                    siteName: 'LUXE',
                    siteDescription: 'Premium Fashion for the Modern World',
                    companyName: 'LUXE Fashion Inc.',
                    companyEmail: 'info@luxe.com',
                    companyPhone: '+1 (555) 123-4567',
                    enableNewsletter: true,
                    enableContactForm: true,
                    currency: 'USD'
                },
                source: 'fallback'
            });
        }

        const settings = await Settings.getSettings();
        
        // Return only public settings (not sensitive data)
        const publicSettings = {
            siteName: settings.siteName,
            siteDescription: settings.siteDescription,
            companyName: settings.companyName,
            companyEmail: settings.companyEmail,
            companyPhone: settings.companyPhone,
            companyAddress: settings.companyAddress,
            businessHours: settings.businessHours,
            enableNewsletter: settings.enableNewsletter,
            enableContactForm: settings.enableContactForm,
            currency: settings.currency,
            socialMedia: settings.socialMedia
        };
        
        res.json({
            status: 'success',
            data: publicSettings,
            source: 'database'
        });
        
    } catch (error) {
        console.error('❌ Get public settings error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Failed to get settings'
        });
    }
});

// Email test endpoint (for development)
app.post('/api/email/test', authMiddleware, async (req, res) => {
    try {
        const { toEmail } = req.body;

        if (!toEmail) {
            return res.status(400).json({
                status: 'error',
                message: 'Email address is required'
            });
        }

        const result = await emailService.sendTestEmail(toEmail);

        res.json({
            status: result.success ? 'success' : 'error',
            message: result.success ? 'Test email sent successfully' : result.message,
            data: result.success ? {
                messageId: result.messageId,
                previewUrl: result.previewUrl
            } : null
        });

    } catch (error) {
        console.error('❌ Test email error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Failed to send test email'
        });
    }
});

// Image Upload Routes
console.log('📸 Setting up image upload routes...');

// Single image upload
app.post('/api/upload/single', authMiddleware, upload.single('image'), handleMulterError, (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({
                status: 'error',
                message: 'No image file provided'
            });
        }

        const uploadType = req.body.uploadType || 'collections';
        const fileUrl = getFileUrl(req.file.filename, uploadType);

        console.log(`📸 Image uploaded: ${req.file.filename}`);

        res.json({
            status: 'success',
            message: 'Image uploaded successfully',
            data: {
                filename: req.file.filename,
                originalName: req.file.originalname,
                url: fileUrl,
                size: req.file.size,
                mimetype: req.file.mimetype,
                uploadType: uploadType
            }
        });

    } catch (error) {
        console.error('❌ Image upload error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Failed to upload image'
        });
    }
});

// Multiple images upload
app.post('/api/upload/multiple', authMiddleware, upload.array('images', 10), handleMulterError, (req, res) => {
    try {
        if (!req.files || req.files.length === 0) {
            return res.status(400).json({
                status: 'error',
                message: 'No image files provided'
            });
        }

        const uploadType = req.body.uploadType || 'collections';
        const uploadedFiles = req.files.map(file => ({
            filename: file.filename,
            originalName: file.originalname,
            url: getFileUrl(file.filename, uploadType),
            size: file.size,
            mimetype: file.mimetype
        }));

        console.log(`📸 ${req.files.length} images uploaded`);

        res.json({
            status: 'success',
            message: `${req.files.length} images uploaded successfully`,
            data: {
                files: uploadedFiles,
                count: req.files.length,
                uploadType: uploadType
            }
        });

    } catch (error) {
        console.error('❌ Multiple image upload error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Failed to upload images'
        });
    }
});

// Delete uploaded image
app.delete('/api/upload/:filename', authMiddleware, (req, res) => {
    try {
        const { filename } = req.params;
        const { uploadType = 'collections' } = req.query;

        if (!filename) {
            return res.status(400).json({
                status: 'error',
                message: 'Filename is required'
            });
        }

        const filePath = getFilePath(filename, uploadType);
        const deleted = deleteUploadedFile(filePath);

        if (deleted) {
            res.json({
                status: 'success',
                message: 'Image deleted successfully',
                data: { filename, uploadType }
            });
        } else {
            res.status(404).json({
                status: 'error',
                message: 'Image not found'
            });
        }

    } catch (error) {
        console.error('❌ Image deletion error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Failed to delete image'
        });
    }
});

// Get uploaded images list
app.get('/api/upload/list', authMiddleware, (req, res) => {
    try {
        const { uploadType = 'collections' } = req.query;
        const fs = require('fs');
        const path = require('path');

        const uploadsDir = uploadType === 'products' 
            ? path.join(__dirname, 'uploads', 'images', 'products')
            : path.join(__dirname, 'uploads', 'images', 'collections');

        if (!fs.existsSync(uploadsDir)) {
            return res.json({
                status: 'success',
                data: {
                    images: [],
                    count: 0,
                    uploadType
                }
            });
        }

        const files = fs.readdirSync(uploadsDir)
            .filter(file => {
                const ext = path.extname(file).toLowerCase();
                return ['.jpg', '.jpeg', '.png', '.gif', '.webp'].includes(ext);
            })
            .map(file => {
                const filePath = path.join(uploadsDir, file);
                const stats = fs.statSync(filePath);
                
                return {
                    filename: file,
                    url: getFileUrl(file, uploadType),
                    size: stats.size,
                    uploadedAt: stats.birthtime,
                    modifiedAt: stats.mtime
                };
            })
            .sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt));

        res.json({
            status: 'success',
            data: {
                images: files,
                count: files.length,
                uploadType
            }
        });

    } catch (error) {
        console.error('❌ List images error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Failed to list images'
        });
    }
});

// Image upload for collection update
app.post('/api/collections/:id/upload-image', authMiddleware, upload.single('image'), handleMulterError, async (req, res) => {
    try {
        const { id } = req.params;

        if (!req.file) {
            return res.status(400).json({
                status: 'error',
                message: 'No image file provided'
            });
        }

        if (!dbConnected) {
            return res.status(400).json({
                status: 'error',
                message: 'Collection image update not available in fallback mode'
            });
        }

        const fileUrl = getFileUrl(req.file.filename, 'collections');

        // Update collection with new image
        const collection = await Collection.findByIdAndUpdate(
            id,
            { image: fileUrl },
            { new: true }
        );

        if (!collection) {
            // Delete the uploaded file since collection wasn't found
            deleteUploadedFile(getFilePath(req.file.filename, 'collections'));
            
            return res.status(404).json({
                status: 'error',
                message: 'Collection not found'
            });
        }

        console.log(`📸 Collection image updated: ${collection.name}`);

        res.json({
            status: 'success',
            message: 'Collection image updated successfully',
            data: {
                collection: collection,
                image: {
                    filename: req.file.filename,
                    url: fileUrl,
                    size: req.file.size
                }
            }
        });

    } catch (error) {
        // Clean up uploaded file on error
        if (req.file) {
            deleteUploadedFile(getFilePath(req.file.filename, 'collections'));
        }

        console.error('❌ Collection image upload error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Failed to update collection image'
        });
    }
});

// Cart management
let fallbackCart = []; // Fallback for when database is not connected

app.get('/api/cart', async (req, res) => {
    try {
        const sessionId = req.query.sessionId || 'default-session';
        
        let cartData;
        
        if (dbConnected) {
            const cart = await Cart.findOrCreate(sessionId);
            cartData = {
                items: cart.items,
                totalItems: cart.totalItems,
                totalPrice: cart.totalPrice,
                sessionId: cart.sessionId
            };
        } else {
            cartData = {
                items: fallbackCart,
                totalItems: fallbackCart.length,
                totalPrice: fallbackCart.reduce((sum, item) => sum + (item.price * item.quantity), 0),
                sessionId
            };
        }
        
        res.json({
            status: 'success',
            data: cartData
        });
        
    } catch (error) {
        console.error('❌ Cart fetch error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Failed to fetch cart'
        });
    }
});

app.post('/api/cart', async (req, res) => {
    try {
        const { productId, name, price, image, quantity = 1, sessionId = 'default-session' } = req.body;
        
        if (!productId || !name || !price) {
            return res.status(400).json({
                status: 'error',
                message: 'Product ID, name, and price are required'
            });
        }

        let cartData;
        
        if (dbConnected) {
            const cart = await Cart.findOrCreate(sessionId);
            await cart.addItem({ productId, name, price, image, quantity });
            cartData = {
                items: cart.items,
                totalItems: cart.totalItems,
                totalPrice: cart.totalPrice
            };
        } else {
            const item = { productId, name, price, image, quantity, id: Date.now() };
            fallbackCart.push(item);
            cartData = {
                items: fallbackCart,
                totalItems: fallbackCart.length,
                totalPrice: fallbackCart.reduce((sum, item) => sum + (item.price * item.quantity), 0)
            };
        }
        
        res.json({
            status: 'success',
            message: 'Item added to cart successfully',
            data: cartData
        });
        
    } catch (error) {
        console.error('❌ Cart add error:', error);
        res.status(500).json({
            status: 'error',
            message: 'Failed to add item to cart'
        });
    }
});

// Main website routes
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'clothing-brand.html'));
});

app.get('/home', (req, res) => {
    res.sendFile(path.join(__dirname, 'clothing-brand.html'));
});

app.get('/collections', (req, res) => {
    res.sendFile(path.join(__dirname, 'collections.html'));
});

app.get('/men', (req, res) => {
    res.sendFile(path.join(__dirname, 'men.html'));
});

app.get('/women', (req, res) => {
    res.sendFile(path.join(__dirname, 'women.html'));
});

app.get('/accessories', (req, res) => {
    res.sendFile(path.join(__dirname, 'accessories.html'));
});

app.get('/about', (req, res) => {
    res.sendFile(path.join(__dirname, 'clothing-brand.html'));
});

app.get('/contact', (req, res) => {
    res.sendFile(path.join(__dirname, 'contact.html'));
});

// Login page route
app.get('/login', (req, res) => {
    res.sendFile(path.join(__dirname, 'login.html'));
});

// Product page route
app.get('/product', (req, res) => {
    res.sendFile(path.join(__dirname, 'product.html'));
});

// Admin panel route (protected)
app.get('/admin', authMiddleware, (req, res) => {
    res.sendFile(path.join(__dirname, 'admin.html'));
});

// Protect admin API routes
app.use('/api/collections', (req, res, next) => {
    // Allow GET requests for public viewing
    if (req.method === 'GET') {
        return next();
    }
    // Protect POST, PUT, DELETE operations
    authMiddleware(req, res, next);
});

app.use('/api/newsletter', (req, res, next) => {
    // Allow POST for public newsletter signup
    if (req.method === 'POST') {
        return next();
    }
    // Protect other operations
    authMiddleware(req, res, next);
});

app.use('/api/contact', (req, res, next) => {
    // Allow POST for public contact form
    if (req.method === 'POST') {
        return next();
    }
    // Protect other operations
    authMiddleware(req, res, next);
});

// Start server
app.listen(PORT, () => {
    console.log('\n🎉 LUXE Backend Server Started!');
    console.log(`🌐 Frontend: http://localhost:${PORT}`);
    console.log(`🔧 Admin Panel: http://localhost:${PORT}/admin`);
    console.log(`📊 API Health: http://localhost:${PORT}/api/health`);
    console.log(`🛍️ Collections API: http://localhost:${PORT}/api/collections`);
    console.log('✅ Full-stack application ready!\n');
});

module.exports = app;