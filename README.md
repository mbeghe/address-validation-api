# Address Validation API

A NestJS backend API for validating and standardizing US property addresses using Google's Address Validation API.

## Overview

This API provides a single endpoint that accepts free-form text addresses and returns structured, validated address information. It handles edge cases gracefully and indicates whether an address is valid, corrected, or unverifiable.

## Requirements

- Node.js (v18 or higher)
- npm or yarn
- Google Address Validation API key

## Getting Started

### 1. Clone the repository
```bash
git clone <repository-url>
cd address-validation-api
```

### 2. Install dependencies
```bash
npm install
```

### 3. Environment setup
Copy the example environment file and configure your Google API key:
```bash
cp env.example .env
```

Edit `.env` and add your Google API key:
```env
GOOGLE_API_KEY=your_google_api_key_here
PORT=3000
NODE_ENV=development
```

### 4. Run the application
```bash
# Development mode
npm run start:dev

# Production build
npm run build
npm run start:prod
```

The API will be available at `http://localhost:3000/api/v1`

## API Endpoints

### POST /api/v1/validate-address

Validates and standardizes a US property address.

**Request Body:**
```json
{
  "address": "123 Main St, New York, NY 10001"
}
```

**Response:**
```json
{
  "status": "valid",
  "originalAddress": "123 Main St, New York, NY 10001",
  "validatedAddress": {
    "street": "123 Main St",
    "number": "123",
    "city": "New York",
    "state": "NY",
    "zipCode": "10001"
  },
  "confidence": "high",
  "message": "Address validated successfully",
  "source": "Google Address Validation API"
}
```

**Status Types:**
- `valid`: Address is complete and accurate
- `corrected`: Address was corrected during validation
- `unverifiable`: Address needs fixing or is incomplete

**Error Response:**
```json
{
  "statusCode": 400,
  "message": "API key not valid",
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

## Development

This project was developed using **Cursor** as an AI Assistant to help establish the basic NestJS structure and implement the core functionality. The AI assistant was instrumental in:

- Setting up the initial NestJS project structure
- Writing unit tests and ensuring proper test coverage
- Configuring TypeScript and development tools

## Features

- ✅ Google Address Validation API integration
- ✅ Comprehensive error handling
- ✅ Request/response logging
- ✅ Input validation with DTOs
- ✅ TypeScript support
- ✅ Unit tests included

## Testing

Run the test suite:
```bash
npm run test
```
