# LUXE Clothing Brand - API Documentation

## 🚀 Base URL
```
http://localhost:5000/api
```

## 📋 Collections API Endpoints

### 1. Get All Collections (Advanced)
**GET** `/collections`

**Query Parameters:**
- `category` - Filter by category (seasonal, streetwear, formal, denim, activewear)
- `featured` - Filter by featured status (true/false)
- `search` - Search in name and description
- `sort` - Sort field (createdAt, name, category) [default: createdAt]
- `order` - Sort order (asc/desc) [default: desc]
- `page` - Page number [default: 1]
- `limit` - Items per page [default: 10]

**Examples:**
```bash
# Get all collections
GET /collections

# Get featured collections only
GET /collections?featured=true

# Get streetwear collections
GET /collections?category=streetwear

# Search for "spring" collections
GET /collections?search=spring

# Get collections sorted by name (ascending)
GET /collections?sort=name&order=asc

# Get page 2 with 5 items per page
GET /collections?page=2&limit=5

# Combined filters
GET /collections?category=formal&featured=true&sort=name
```

**Response:**
```json
{
  "status": "success",
  "data": [...collections],
  "pagination": {
    "currentPage": 1,
    "totalPages": 3,
    "totalItems": 25,
    "itemsPerPage": 10,
    "hasNext": true,
    "hasPrev": false
  },
  "filters": {
    "category": "streetwear",
    "featured": "true",
    "search": null
  },
  "source": "database"
}
```

### 2. Get Single Collection
**GET** `/collections/:id`

**Example:**
```bash
GET /collections/60d5ecb74f0a4b2d1c8e7f6a
```

**Response:**
```json
{
  "status": "success",
  "data": {
    "_id": "60d5ecb74f0a4b2d1c8e7f6a",
    "name": "SPRING ESSENTIALS",
    "description": "Fresh starts, bold statements",
    "price": "From $89",
    "image": "https://...",
    "category": "seasonal",
    "featured": true,
    "products": [
      {
        "_id": "60d5ecb74f0a4b2d1c8e7f6b",
        "name": "Cotton Blend Tee",
        "price": 89,
        "image": "https://...",
        "sizes": ["S", "M", "L", "XL"],
        "colors": ["White", "Black", "Navy"],
        "inStock": true
      }
    ],
    "createdAt": "2024-01-15T10:30:00.000Z",
    "updatedAt": "2024-01-15T10:30:00.000Z"
  }
}
```

### 3. Create New Collection
**POST** `/collections`

**Request Body:**
```json
{
  "name": "WINTER COLLECTION",
  "description": "Warm and stylish winter essentials",
  "price": "From $149",
  "image": "https://example.com/winter-collection.jpg",
  "category": "seasonal",
  "featured": true,
  "products": [
    {
      "name": "Wool Sweater",
      "price": 149,
      "image": "https://example.com/sweater.jpg",
      "sizes": ["S", "M", "L", "XL"],
      "colors": ["Gray", "Navy", "Burgundy"],
      "inStock": true
    }
  ]
}
```

**Response:**
```json
{
  "status": "success",
  "message": "Collection created successfully",
  "data": {
    "_id": "60d5ecb74f0a4b2d1c8e7f6c",
    "name": "WINTER COLLECTION",
    "description": "Warm and stylish winter essentials",
    ...
    "createdAt": "2024-01-15T10:30:00.000Z"
  }
}
```

### 4. Update Collection
**PUT** `/collections/:id`

**Request Body (partial update):**
```json
{
  "name": "UPDATED WINTER COLLECTION",
  "featured": false,
  "price": "From $129"
}
```

**Response:**
```json
{
  "status": "success",
  "message": "Collection updated successfully",
  "data": {
    "_id": "60d5ecb74f0a4b2d1c8e7f6c",
    "name": "UPDATED WINTER COLLECTION",
    "featured": false,
    "price": "From $129",
    ...
    "updatedAt": "2024-01-15T11:00:00.000Z"
  }
}
```

### 5. Delete Collection
**DELETE** `/collections/:id`

**Response:**
```json
{
  "status": "success",
  "message": "Collection deleted successfully",
  "data": {
    "id": "60d5ecb74f0a4b2d1c8e7f6c",
    "name": "WINTER COLLECTION"
  }
}
```

### 6. Add Product to Collection
**POST** `/collections/:id/products`

**Request Body:**
```json
{
  "name": "Cashmere Scarf",
  "price": 89,
  "image": "https://example.com/scarf.jpg",
  "sizes": ["One Size"],
  "colors": ["Black", "Gray", "Camel"],
  "inStock": true
}
```

**Response:**
```json
{
  "status": "success",
  "message": "Product added to collection successfully",
  "data": {
    "_id": "60d5ecb74f0a4b2d1c8e7f6c",
    "name": "WINTER COLLECTION",
    "products": [
      ...,
      {
        "_id": "60d5ecb74f0a4b2d1c8e7f6d",
        "name": "Cashmere Scarf",
        "price": 89,
        ...
      }
    ]
  }
}
```

### 7. Remove Product from Collection
**DELETE** `/collections/:id/products/:productId`

**Response:**
```json
{
  "status": "success",
  "message": "Product removed successfully",
  "data": {
    "productId": "60d5ecb74f0a4b2d1c8e7f6d",
    "name": "Cashmere Scarf"
  }
}
```

## 📧 Newsletter API

### Subscribe to Newsletter
**POST** `/newsletter`

**Request Body:**
```json
{
  "email": "customer@example.com"
}
```

**Response:**
```json
{
  "status": "success",
  "message": "Successfully subscribed to newsletter!",
  "data": {
    "email": "customer@example.com"
  }
}
```

## 📬 Contact API

### Submit Contact Form
**POST** `/contact`

**Request Body:**
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "subject": "Product Inquiry",
  "message": "I'd like to know more about your winter collection."
}
```

**Response:**
```json
{
  "status": "success",
  "message": "Message sent successfully! We'll get back to you soon.",
  "data": {
    "name": "John Doe",
    "email": "john@example.com",
    "subject": "Product Inquiry"
  }
}
```

## 🛍️ Cart API

### Get Cart
**GET** `/cart?sessionId=user-session-123`

**Response:**
```json
{
  "status": "success",
  "data": {
    "items": [
      {
        "_id": "60d5ecb74f0a4b2d1c8e7f6e",
        "productId": "product-123",
        "name": "Cotton Tee",
        "price": 89,
        "quantity": 2,
        "subtotal": 178
      }
    ],
    "totalItems": 2,
    "totalPrice": 178,
    "sessionId": "user-session-123"
  }
}
```

### Add Item to Cart
**POST** `/cart`

**Request Body:**
```json
{
  "productId": "product-123",
  "name": "Cotton Tee",
  "price": 89,
  "image": "https://example.com/tee.jpg",
  "quantity": 1,
  "sessionId": "user-session-123"
}
```

**Response:**
```json
{
  "status": "success",
  "message": "Item added to cart successfully",
  "data": {
    "items": [...],
    "totalItems": 3,
    "totalPrice": 267
  }
}
```

## 🔍 Testing with Curl

### Create a new collection:
```bash
curl -X POST http://localhost:5000/api/collections \
  -H "Content-Type: application/json" \
  -d '{
    "name": "SUMMER VIBES",
    "description": "Light and breezy summer essentials",
    "price": "From $59",
    "image": "https://example.com/summer.jpg",
    "category": "seasonal",
    "featured": true
  }'
```

### Get featured collections:
```bash
curl "http://localhost:5000/api/collections?featured=true"
```

### Search collections:
```bash
curl "http://localhost:5000/api/collections?search=summer"
```

### Update a collection:
```bash
curl -X PUT http://localhost:5000/api/collections/COLLECTION_ID \
  -H "Content-Type: application/json" \
  -d '{
    "price": "From $49",
    "featured": false
  }'
```

### Delete a collection:
```bash
curl -X DELETE http://localhost:5000/api/collections/COLLECTION_ID
```

## 🚨 Error Responses

All endpoints return consistent error responses:

```json
{
  "status": "error",
  "message": "Detailed error message"
}
```

**Common HTTP Status Codes:**
- `200` - Success
- `201` - Created
- `400` - Bad Request (validation errors)
- `404` - Not Found
- `500` - Internal Server Error

## 🔧 Development Notes

- The API includes fallback mode for when MongoDB is not connected
- All endpoints support both database and in-memory storage
- Input validation is applied on all POST/PUT requests
- Proper error handling with descriptive messages
- Consistent JSON response format across all endpoints

