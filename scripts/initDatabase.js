const bcrypt = require('bcryptjs');
const { supabase, testConnection, dbHelpers } = require('../config/supabase');

async function initDatabase() {
  try {
    console.log('🚀 Initializing Supabase database...');
    
    // Test Supabase connection
    const connected = await testConnection();
    if (!connected) {
      throw new Error('Failed to connect to Supabase');
    }
    
    console.log('📋 Note: Please ensure you have run the SQL schema in your Supabase dashboard');
    console.log('   File: database/supabase-schema.sql');
    
    // Check if tables exist and seed data if needed
    await seedInitialData();

    console.log('✅ Database initialization completed successfully!\n');
    console.log('🔑 Default admin credentials:');
    console.log('   Email: admin@photostudio.com');
    console.log('   Password: admin123\n');
    
  } catch (error) {
    console.error('❌ Database initialization failed:', error);
    throw error;
  }
}

// Seed initial data if tables are empty
async function seedInitialData() {
  try {
    // Check if services exist
    const { data: services } = await dbHelpers.getAll('services', 'id', { column: 'id', ascending: true });
    
    if (!services || services.length === 0) {
      console.log('🌱 Seeding initial services...');
      const sampleServices = [
        {
          name: 'Portrait Photography',
          description: 'Professional headshots and personal portraits with studio lighting and expert composition.',
          icon: '📸',
          price_starting: 150.00,
          features: ['Individual portraits', 'Family photos', 'Professional headshots', 'Maternity shoots'],
          display_order: 1
        },
        {
          name: 'Wedding Photography',
          description: 'Complete wedding day coverage capturing every precious moment of your special celebration.',
          icon: '💍',
          price_starting: 800.00,
          features: ['Ceremony photography', 'Reception coverage', 'Bridal portraits', 'Family group photos', 'Candid moments'],
          display_order: 2
        },
        {
          name: 'Pre-Wedding Shoots',
          description: 'Romantic pre-wedding photography sessions to capture your love story before the big day.',
          icon: '💕',
          price_starting: 300.00,
          features: ['Engagement sessions', 'Couple portraits', 'Outdoor locations', 'Save-the-date photos', 'Theme-based shoots'],
          display_order: 3
        },
        {
          name: 'Commercial Photography',
          description: 'High-quality commercial photography for businesses, products, and corporate events.',
          icon: '🏢',
          price_starting: 200.00,
          features: ['Product photography', 'Corporate events', 'Business portraits', 'Marketing materials'],
          display_order: 4
        },
        {
          name: 'Event Photography',
          description: 'Comprehensive event coverage capturing all the important moments of your special occasions.',
          icon: '🎉',
          price_starting: 250.00,
          features: ['Birthday parties', 'Corporate events', 'Anniversaries', 'Celebrations'],
          display_order: 5
        }
      ];

      for (const service of sampleServices) {
        try {
          await dbHelpers.insert('services', service);
          console.log(`✅ Inserted service: ${service.name}`);
        } catch (error) {
          console.log(`⚠️ Service already exists: ${service.name}`);
        }
      }
    }

    // Check if gallery items exist
    const { data: galleryItems } = await dbHelpers.getAll('gallery_items', 'id', { column: 'id', ascending: true });
    
    if (!galleryItems || galleryItems.length === 0) {
      console.log('🌱 Seeding initial gallery items...');
      const sampleGallery = [
        {
          title: 'Portrait Session',
          description: 'Professional headshot',
          category: 'portrait',
          image_path: 'images/portrait-1.jpg',
          image_alt: 'Portrait Photography Sample',
          display_order: 1
        },
        {
          title: 'Product Shoot',
          description: 'Commercial photography',
          category: 'commercial',
          image_path: 'images/commercial-1.jpg',
          image_alt: 'Commercial Photography Sample',
          display_order: 2
        },
        {
          title: 'Wedding Ceremony',
          description: 'Beautiful wedding moments',
          category: 'wedding',
          image_path: 'images/wedding-1.jpg',
          image_alt: 'Wedding Photography Sample',
          display_order: 3
        },
        {
          title: 'Wedding Reception',
          description: 'Celebration and joy captured',
          category: 'wedding',
          image_path: 'images/wedding-2.jpg',
          image_alt: 'Wedding Reception Photography',
          display_order: 4
        },
        {
          title: 'Engagement Session',
          description: 'Romantic couple portraits',
          category: 'prewedding',
          image_path: 'images/prewedding-1.jpg',
          image_alt: 'Pre-Wedding Photography Sample',
          display_order: 5
        },
        {
          title: 'Outdoor Romance',
          description: 'Love story in nature',
          category: 'prewedding',
          image_path: 'images/prewedding-2.jpg',
          image_alt: 'Pre-Wedding Outdoor Shoot',
          display_order: 6
        },
        {
          title: 'Corporate Event',
          description: 'Professional event coverage',
          category: 'event',
          image_path: 'images/event-1.jpg',
          image_alt: 'Event Photography Sample',
          display_order: 7
        }
      ];

      for (const item of sampleGallery) {
        try {
          await dbHelpers.insert('gallery_items', item);
          console.log(`✅ Inserted gallery item: ${item.title}`);
        } catch (error) {
          console.log(`⚠️ Gallery item already exists: ${item.title}`);
        }
      }
    }

    // Check if admin user exists
    const { data: adminUsers } = await dbHelpers.find('admin_users', { email: 'admin@photostudio.com' });
    
    if (!adminUsers || adminUsers.length === 0) {
      console.log('🌱 Creating default admin user...');
      const adminEmail = process.env.ADMIN_EMAIL || 'admin@photostudio.com';
      const adminPassword = process.env.ADMIN_PASSWORD || 'admin123';
      const passwordHash = await bcrypt.hash(adminPassword, 10);

      try {
        await dbHelpers.insert('admin_users', {
          email: adminEmail,
          password_hash: passwordHash,
          name: 'Administrator',
          role: 'admin'
        });
        console.log(`✅ Created admin user: ${adminEmail}`);
      } catch (error) {
        console.log(`⚠️ Admin user already exists: ${adminEmail}`);
      }
    }
  } catch (error) {
    console.error('Error seeding initial data:', error);
    throw error;
  }
}

module.exports = initDatabase;

// Run directly if called from command line
if (require.main === module) {
  require('dotenv').config();
  
  initDatabase()
    .then(() => {
      console.log('Database initialization completed!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('Database initialization failed:', error);
      process.exit(1);
    });
}

// Run directly if called from command line
if (require.main === module) {
  require('dotenv').config();
  
  initDatabase()
    .then(() => {
      console.log('Database initialization completed!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('Database initialization failed:', error);
      process.exit(1);
    });
}
