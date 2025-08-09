// Database Configuration for LUXE Clothing Brand
const mongoose = require('mongoose');

// MongoDB connection function
const connectDB = async () => {
    try {
        // Try to connect to local MongoDB first, fallback to cloud
        const mongoURI = process.env.MONGODB_URI || 'mongodb://localhost:27017/luxe-clothing';
        
        console.log('🔌 Connecting to MongoDB...');
        
        const conn = await mongoose.connect(mongoURI, {
            // Modern Mongoose doesn't need these options, but keeping for compatibility
        });

        console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
        console.log(`📊 Database: ${conn.connection.name}`);
        
        // Listen for connection events
        mongoose.connection.on('connected', () => {
            console.log('📡 Mongoose connected to MongoDB');
        });

        mongoose.connection.on('error', (err) => {
            console.error('❌ Mongoose connection error:', err);
        });

        mongoose.connection.on('disconnected', () => {
            console.log('📴 Mongoose disconnected from MongoDB');
        });

        // Graceful shutdown
        process.on('SIGINT', async () => {
            console.log('\n🔌 Closing MongoDB connection...');
            await mongoose.connection.close();
            console.log('✅ MongoDB connection closed');
            process.exit(0);
        });

        return conn;
        
    } catch (error) {
        console.error('❌ MongoDB connection failed:', error.message);
        
        // If MongoDB is not available, use in-memory fallback
        console.log('⚠️  Falling back to in-memory storage for development');
        console.log('💡 To use persistent storage, install and start MongoDB:');
        console.log('   - Download: https://www.mongodb.com/try/download/community');
        console.log('   - Start: mongod');
        console.log('   - Or use MongoDB Atlas cloud database\n');
        
        // Return null to indicate fallback mode
        return null;
    }
};

// Initialize sample data if database is empty
const initializeData = async () => {
    try {
        const Collection = require('../models/Collection');
        
        // Check if collections already exist
        const existingCollections = await Collection.countDocuments();
        
        if (existingCollections === 0) {
            console.log('📊 Initializing sample collections...');
            
            const sampleCollections = [
                {
                    name: "SPRING ESSENTIALS",
                    description: "Fresh starts, bold statements",
                    price: "From $89",
                    image: "https://images.unsplash.com/photo-1558769132-cb1aea458c5e?w=800",
                    category: "seasonal",
                    featured: true,
                    products: [
                        {
                            name: "Cotton Blend Tee",
                            price: 89,
                            image: "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=400",
                            sizes: ["S", "M", "L", "XL"],
                            colors: ["White", "Black", "Navy"]
                        },
                        {
                            name: "Linen Button Shirt",
                            price: 129,
                            image: "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?w=400",
                            sizes: ["S", "M", "L", "XL"],
                            colors: ["Light Blue", "White", "Beige"]
                        }
                    ]
                },
                {
                    name: "URBAN STREETWEAR",
                    description: "City vibes, comfort first",
                    price: "From $129",
                    image: "https://images.unsplash.com/photo-1434389677669-e08b4cac3105?w=800",
                    category: "streetwear",
                    featured: true,
                    products: [
                        {
                            name: "Oversized Hoodie",
                            price: 129,
                            image: "https://images.unsplash.com/photo-1556821840-3a9c6dcff18b?w=400",
                            sizes: ["M", "L", "XL", "XXL"],
                            colors: ["Black", "Gray", "Olive"]
                        }
                    ]
                },
                {
                    name: "FORMAL ELEGANCE",
                    description: "Sophistication redefined",
                    price: "From $199",
                    image: "https://images.unsplash.com/photo-1445205170230-053b83016050?w=800",
                    category: "formal",
                    featured: true,
                    products: [
                        {
                            name: "Tailored Blazer",
                            price: 299,
                            image: "https://images.unsplash.com/photo-1594938298603-c8148c4dae35?w=400",
                            sizes: ["S", "M", "L", "XL"],
                            colors: ["Navy", "Charcoal", "Black"]
                        }
                    ]
                },
                {
                    name: "SUMMER BREEZE",
                    description: "Light, airy, effortless",
                    price: "From $69",
                    image: "https://images.unsplash.com/photo-1428790031246-698d71b6fe46?w=800",
                    category: "seasonal",
                    featured: true
                },
                {
                    name: "DENIM CLASSICS",
                    description: "Timeless, versatile, iconic",
                    price: "From $149",
                    image: "https://images.unsplash.com/photo-1566479179817-c5e05dca95c8?w=800",
                    category: "denim",
                    featured: true
                },
                {
                    name: "ACTIVEWEAR",
                    description: "Performance meets style",
                    price: "From $89",
                    image: "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=800",
                    category: "activewear",
                    featured: true
                }
            ];

            await Collection.insertMany(sampleCollections);
            console.log('✅ Sample collections created successfully!');
        } else {
            console.log(`📊 Found ${existingCollections} existing collections`);
        }
        
    } catch (error) {
        console.error('❌ Error initializing data:', error.message);
    }
};

module.exports = {
    connectDB,
    initializeData
};

