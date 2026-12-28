import mongoose from "mongoose";

const MONGODB_URL = process.env.MONGODB_URI
const DB_CONNECTION_TIMEOUT_MS = 8000

let cached = global.mongoose
if(!cached){
    cached = global.mongoose = {
        conn: null,
        promise: null,
    };
}

export class DatabaseConnectionError extends Error {
    constructor(message = 'Database is temporarily unavailable. Please try again shortly.') {
        super(message)
        this.name = 'DatabaseConnectionError'
    }
}

export const connectDB = async () => {
    if (cached.conn) return cached.conn
    if (!MONGODB_URL) {
        throw new DatabaseConnectionError('Database connection is not configured.')
    }

    if (!cached.promise) {
        cached.promise = Promise.resolve()
            .then(() => mongoose.connect(MONGODB_URL, {
                dbName: 'NEXTJS-ECOMMERCE-WEBSITE',
                bufferCommands: false,
                serverSelectionTimeoutMS: DB_CONNECTION_TIMEOUT_MS,
                connectTimeoutMS: DB_CONNECTION_TIMEOUT_MS,
            }))
            .catch((error) => {
                cached.promise = null
                console.error('MongoDB connection failed:', error?.name || 'UnknownError')
                throw new DatabaseConnectionError()
            })
    }

    cached.conn = await cached.promise
    return cached.conn
}