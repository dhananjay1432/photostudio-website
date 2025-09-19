const { createClient } = require('@supabase/supabase-js');

// Supabase configuration
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  throw new Error('Missing Supabase URL or API key. Please check your environment variables.');
}

// Create Supabase client
const supabase = createClient(supabaseUrl, supabaseKey);

// Test connection
const testConnection = async () => {
  try {
    const { data, error } = await supabase.from('services').select('count').limit(1);
    if (error && error.code !== 'PGRST116') { // PGRST116 means table doesn't exist yet, which is OK
      console.warn('Supabase connection test warning:', error.message);
    } else {
      console.log('✅ Connected to Supabase successfully');
    }
    return true;
  } catch (error) {
    console.error('❌ Failed to connect to Supabase:', error.message);
    return false;
  }
};

// Database helper functions
const dbHelpers = {
  // Generic query with error handling
  async query(table, operation) {
    try {
      const result = await operation;
      if (result.error) {
        console.error(`Database error on ${table}:`, result.error);
        throw new Error(result.error.message || 'Database operation failed');
      }
      return result;
    } catch (error) {
      console.error(`Database query failed on ${table}:`, error);
      throw error;
    }
  },

  // Get all records from a table
  async getAll(table, columns = '*', orderBy = null) {
    let query = supabase.from(table).select(columns);
    if (orderBy) {
      query = query.order(orderBy.column, { ascending: orderBy.ascending ?? true });
    }
    return this.query(table, query);
  },

  // Get a single record by ID
  async getById(table, id, columns = '*') {
    const query = supabase.from(table).select(columns).eq('id', id).single();
    return this.query(table, query);
  },

  // Insert a new record
  async insert(table, data) {
    const query = supabase.from(table).insert(data).select();
    return this.query(table, query);
  },

  // Update a record
  async update(table, id, data) {
    const query = supabase.from(table).update(data).eq('id', id).select();
    return this.query(table, query);
  },

  // Delete a record
  async delete(table, id) {
    const query = supabase.from(table).delete().eq('id', id);
    return this.query(table, query);
  },

  // Count records
  async count(table, filters = {}) {
    let query = supabase.from(table).select('*', { count: 'exact', head: true });
    
    // Apply filters if provided
    Object.entries(filters).forEach(([key, value]) => {
      if (Array.isArray(value)) {
        query = query.in(key, value);
      } else if (typeof value === 'object' && value !== null) {
        // Handle comparison operators like { gte: 10 }
        Object.entries(value).forEach(([op, val]) => {
          query = query[op](key, val);
        });
      } else if (value !== undefined && value !== null) {
        query = query.eq(key, value);
      }
    });
    
    const result = await this.query(table, query);
    return { count: result.count || 0 };
  },

  // Custom query with filters
  async find(table, filters = {}, columns = '*', orderBy = null, limit = null) {
    let query = supabase.from(table).select(columns);
    
    // Apply filters
    Object.entries(filters).forEach(([key, value]) => {
      if (Array.isArray(value)) {
        query = query.in(key, value);
      } else if (typeof value === 'object' && value !== null) {
        // Handle comparison operators like { gte: 10 }
        Object.entries(value).forEach(([op, val]) => {
          query = query[op](key, val);
        });
      } else if (value !== undefined && value !== null) {
        query = query.eq(key, value);
      }
    });
    
    // Apply ordering
    if (orderBy) {
      query = query.order(orderBy.column, { ascending: orderBy.ascending ?? true });
    }
    
    // Apply limit
    if (limit) {
      query = query.limit(limit);
    }
    
    return this.query(table, query);
  }
};

module.exports = {
  supabase,
  testConnection,
  dbHelpers
};