import fs from 'fs';
import path from 'path';
import { query, getPool } from '../src/lib/postgres';

export async function runMigration() {
  console.log('🚀 Starting JSON to AWS RDS PostgreSQL Migration...');

  // 1. Read schema DDL and execute table definitions
  const schemaPath = path.join(process.cwd(), 'database', 'schema.sql');
  if (fs.existsSync(schemaPath)) {
    console.log('📄 Executing database/schema.sql DDL definitions...');
    const ddl = fs.readFileSync(schemaPath, 'utf-8');
    await query(ddl);
    console.log('✅ Schema tables, constraints, and indexes created successfully.');
  }

  // 2. Read existing cms_store.json
  const jsonPath = path.join(process.cwd(), 'src', 'data', 'cms_store.json');
  if (!fs.existsSync(jsonPath)) {
    console.log('⚠️ No cms_store.json found to migrate.');
    return;
  }

  const raw = fs.readFileSync(jsonPath, 'utf-8');
  const store = JSON.parse(raw);

  console.log(`📦 Loaded JSON Store:
    - Products: ${store.products?.length || 0}
    - Vendors: ${store.vendors?.length || 0}
    - Workers: ${store.workers?.length || 0}
    - Partners: ${store.partners?.length || 0}
    - Orders: ${store.orders?.length || 0}
    - Bookings: ${store.bookings?.length || 0}
    - Payments: ${store.payments?.length || 0}
    - Customers: ${store.customers?.length || 0}
  `);

  // 3. Migrate Vendors
  if (Array.isArray(store.vendors)) {
    for (const v of store.vendors) {
      await query(
        `INSERT INTO vendors (id, business_name, contact_person, email, phone, password, address, city, state, pincode, gstin, pan, bank_account, ifsc, status, kyc_status, commission_percent)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17)
         ON CONFLICT (id) DO UPDATE SET
           business_name = EXCLUDED.business_name,
           status = EXCLUDED.status,
           kyc_status = EXCLUDED.kyc_status`,
        [
          v.id,
          v.businessName || v.name || 'Vendor Business',
          v.contactPerson || v.ownerName || 'Contact',
          v.email || `${v.id}@vendor.com`,
          v.phone || '+91 98480 00000',
          v.password || 'Vendor@2026!',
          v.address || '',
          v.city || 'Hyderabad',
          v.state || 'Telangana',
          v.pincode || '500034',
          v.gstin || '',
          v.pan || '',
          v.bankAccount || '',
          v.ifsc || '',
          v.status || 'Active',
          v.kycStatus || 'Approved',
          v.commissionPercent || 8.0,
        ]
      );
    }
    console.log(`✅ Migrated ${store.vendors.length} vendors.`);
  }

  // 4. Migrate Products
  if (Array.isArray(store.products)) {
    for (const p of store.products) {
      await query(
        `INSERT INTO products (id, vendor_id, name, category, price_per_sqft, rating, review_count, stock_sqft, min_order_sqft, description, features, image, gallery, status, approval_status, commission_percent)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)
         ON CONFLICT (id) DO UPDATE SET
           name = EXCLUDED.name,
           price_per_sqft = EXCLUDED.price_per_sqft,
           image = EXCLUDED.image,
           status = EXCLUDED.status`,
        [
          p.id,
          p.vendorId || null,
          p.name,
          p.category,
          p.pricePerSqFt || 0,
          p.rating || 4.8,
          p.reviewCount || 100,
          p.stockSqFt || 5000,
          p.minOrderSqFt || 50,
          p.description || '',
          JSON.stringify(p.features || []),
          p.image || '',
          JSON.stringify(p.gallery || []),
          p.status || 'In Stock',
          p.approvalStatus || 'Approved',
          p.commissionPercent || 8.0,
        ]
      );
    }
    console.log(`✅ Migrated ${store.products.length} products.`);
  }

  // 5. Migrate Workers
  if (Array.isArray(store.workers)) {
    for (const w of store.workers) {
      await query(
        `INSERT INTO workers (id, name, skill, category, rating, review_count, experience_years, distance_km, is_online, is_available_now, service_area, about, photo, portfolio_images, phone, whatsapp, verified)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17)
         ON CONFLICT (id) DO UPDATE SET
           name = EXCLUDED.name,
           skill = EXCLUDED.skill,
           phone = EXCLUDED.phone,
           photo = EXCLUDED.photo`,
        [
          w.id,
          w.name,
          w.skill || 'Artisan',
          w.category || 'Masonry',
          w.rating || 4.9,
          w.reviewCount || 80,
          w.experienceYears || 5,
          w.distanceKm || 2.0,
          w.isOnline !== false,
          w.isAvailableNow !== false,
          w.serviceArea || 'Hyderabad Central',
          w.about || '',
          w.photo || '',
          JSON.stringify(w.portfolioImages || []),
          w.phone || '+91 98480 12345',
          w.whatsapp || '+91 98480 12345',
          w.verified !== false,
        ]
      );
    }
    console.log(`✅ Migrated ${store.workers.length} workers.`);
  }

  // 6. Migrate Partners (Drivers / Heavy Fleet)
  if (Array.isArray(store.partners)) {
    for (const pt of store.partners) {
      await query(
        `INSERT INTO partners (id, name, phone, role, service_category, city, experience_years, status, on_duty, active_jobs_count, total_completed_jobs, total_earnings, vehicle_type, vehicle_number, driving_license, aadhaar_number, bank_account, ifsc, photo)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19)
         ON CONFLICT (id) DO UPDATE SET
           name = EXCLUDED.name,
           status = EXCLUDED.status,
           on_duty = EXCLUDED.on_duty`,
        [
          pt.id,
          pt.name,
          pt.phone,
          pt.role || 'Rider',
          pt.serviceCategory || '',
          pt.city || 'Hyderabad',
          pt.experienceYears || 3,
          pt.status || 'Approved',
          pt.onDuty || false,
          pt.activeJobsCount || 0,
          pt.totalCompletedJobs || 0,
          pt.totalEarnings || 0,
          pt.vehicleType || '',
          pt.vehicleNumber || '',
          pt.drivingLicense || '',
          pt.aadhaarNumber || '',
          pt.bankAccount || '',
          pt.ifsc || '',
          pt.photo || '',
        ]
      );
    }
    console.log(`✅ Migrated ${store.partners.length} partners.`);
  }

  // 7. Migrate Customers
  if (Array.isArray(store.customers)) {
    for (const c of store.customers) {
      await query(
        `INSERT INTO customers (id, name, email, phone, city, total_orders, total_spent, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         ON CONFLICT (id) DO UPDATE SET
           name = EXCLUDED.name,
           total_orders = EXCLUDED.total_orders,
           total_spent = EXCLUDED.total_spent`,
        [
          c.id,
          c.name,
          c.email || '',
          c.phone || '',
          c.city || 'Hyderabad',
          c.totalOrders || 0,
          c.totalSpent || 0,
          c.status || 'Active',
        ]
      );
    }
    console.log(`✅ Migrated ${store.customers.length} customers.`);
  }

  // 8. Migrate Orders & Order Items
  if (Array.isArray(store.orders)) {
    for (const o of store.orders) {
      await query(
        `INSERT INTO orders (id, customer_name, customer_phone, customer_email, contact_name, contact_phone, site_address, pickup_location, delivery_coordinates, subtotal, delivery_charges, total_amount, payment_method, payment_status, payment_id, status, scheduled_delivery_date, scheduled_delivery_weekday, scheduled_delivery_time, delivery_notes, tracking_step, driver_location)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22)
         ON CONFLICT (id) DO UPDATE SET
           status = EXCLUDED.status,
           scheduled_delivery_date = EXCLUDED.scheduled_delivery_date,
           scheduled_delivery_weekday = EXCLUDED.scheduled_delivery_weekday,
           scheduled_delivery_time = EXCLUDED.scheduled_delivery_time,
           driver_location = EXCLUDED.driver_location,
           updated_at = CURRENT_TIMESTAMP`,
        [
          o.id,
          o.customerName || o.contactName || 'Customer',
          o.customerPhone || o.contactPhone || '+91 98480 00000',
          o.customerEmail || '',
          o.contactName || o.customerName || 'Customer',
          o.contactPhone || o.customerPhone || '+91 98480 00000',
          o.siteAddress || '',
          JSON.stringify(o.pickupLocation || {
            name: 'Radhesh & Rudresh Central Stockyard',
            address: 'Plot 42, Marble Industrial Complex, Banjara Hills Rd 12, Hyderabad',
            phone: '+91 98480 12345',
            coordinates: [78.4357, 17.4156],
          }),
          JSON.stringify(o.deliveryCoordinates || [78.3845, 17.4483]),
          o.subtotal || 0,
          o.deliveryCharges || 0,
          o.totalAmount || 0,
          o.paymentMethod || 'Razorpay Online',
          o.paymentStatus || 'Pending',
          o.paymentId || '',
          o.status || 'Placed',
          o.scheduledDeliveryDate || null,
          o.scheduledDeliveryWeekday || null,
          o.scheduledDeliveryTime || null,
          o.deliveryNotes || '',
          o.trackingStep || 1,
          o.driverLocation ? JSON.stringify(o.driverLocation) : null,
        ]
      );

      // Migrate Items
      if (Array.isArray(o.items)) {
        await query(`DELETE FROM order_items WHERE order_id = $1`, [o.id]);
        for (const it of o.items) {
          await query(
            `INSERT INTO order_items (order_id, product_id, product_name, product_image, product_category, price_per_sqft, area_sqft, subtotal)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
            [
              o.id,
              it.product?.id || null,
              it.product?.name || 'Marble Slab',
              it.product?.image || '',
              it.product?.category || 'Marble',
              it.product?.pricePerSqFt || 0,
              it.areaSqFt || 0,
              it.subtotal || 0,
            ]
          );
        }
      }
    }
    console.log(`✅ Migrated ${store.orders.length} orders.`);
  }

  // 9. Migrate Worker Bookings
  if (Array.isArray(store.bookings)) {
    for (const b of store.bookings) {
      await query(
        `INSERT INTO worker_bookings (id, worker_id, worker_name, worker_skill, worker_photo, requirement_type, number_of_workers, date, time_slot, site_address, job_description, rate_per_unit, total_amount, status, payment_method, payment_id, payment_status, tracking_step)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18)
         ON CONFLICT (id) DO UPDATE SET
           status = EXCLUDED.status`,
        [
          b.id,
          b.workerId || null,
          b.workerName,
          b.workerSkill || '',
          b.workerPhoto || '',
          b.requirementType || 'Per Day',
          b.numberOfWorkers || 1,
          b.date || '',
          b.timeSlot || '',
          b.siteAddress || '',
          b.jobDescription || '',
          b.ratePerUnit || 0,
          b.totalAmount || 0,
          b.status || 'Accepted',
          b.paymentMethod || 'Direct Artisan Discussion',
          b.paymentId || '',
          b.paymentStatus || 'Pending',
          b.trackingStep || 1,
        ]
      );
    }
    console.log(`✅ Migrated ${store.bookings.length} worker bookings.`);
  }

  // 10. Migrate Payments
  if (Array.isArray(store.payments)) {
    for (const p of store.payments) {
      await query(
        `INSERT INTO payments (id, razorpay_order_id, razorpay_payment_id, amount, currency, status, customer_name, customer_phone, reference_type, reference_id)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
         ON CONFLICT (id) DO NOTHING`,
        [
          p.id,
          p.razorpayOrderId || '',
          p.razorpayPaymentId || `pay_${Date.now()}`,
          p.amount || 0,
          p.currency || 'INR',
          p.status || 'captured',
          p.customerName || 'Customer',
          p.customerPhone || '',
          p.referenceType || 'order',
          p.referenceId || '',
        ]
      );
    }
    console.log(`✅ Migrated ${store.payments.length} payments.`);
  }

  // 11. Migrate Settings
  if (store.settings) {
    const s = store.settings;
    await query(
      `INSERT INTO site_settings (id, company_name, support_phone, support_email, corporate_address, gst_number, min_order_value, platform_commission_percent)
       VALUES ('primary', $1, $2, $3, $4, $5, $6, $7)
       ON CONFLICT (id) DO UPDATE SET
         company_name = EXCLUDED.company_name,
         support_phone = EXCLUDED.support_phone,
         support_email = EXCLUDED.support_email,
         corporate_address = EXCLUDED.corporate_address,
         gst_number = EXCLUDED.gst_number`,
      [
        s.companyName || 'Radhesh & Rudresh Infra Developers Pvt. Ltd.',
        s.supportPhone || '+91 98480 12345',
        s.supportEmail || 'support@radheshrudresh.com',
        s.corporateAddress || 'Plot 42, Banjara Hills, Hyderabad',
        s.gstNumber || '36AAACR9284P1Z3',
        s.minOrderValue || 5000,
        s.platformCommissionPercent || 8.0,
      ]
    );
    console.log('✅ Migrated site settings.');
  }

  console.log('🎉 All JSON database collections successfully migrated to AWS RDS PostgreSQL!');
}

// Allow direct CLI execution: ts-node scripts/migrate-json-to-pg.ts
if (require.main === module) {
  runMigration()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Migration failed:', err);
      process.exit(1);
    });
}
