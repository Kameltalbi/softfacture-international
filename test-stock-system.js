import { createClient } from '@supabase/supabase-js';

// Configuration - replace with your actual values
const supabaseUrl = process.env.VITE_SUPABASE_URL || 'your-supabase-url';
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || 'your-supabase-anon-key';

const supabase = createClient(supabaseUrl, supabaseKey);

async function testStockSystem() {
  console.log('🧪 Testing Stock Management System...\n');

  try {
    // 1. Test get_user_organization_id function
    console.log('1. Testing get_user_organization_id function...');
    const { data: orgData, error: orgError } = await supabase.rpc('get_user_organization_id');
    
    if (orgError) {
      console.log('❌ Error getting organization ID:', orgError.message);
      return;
    }
    
    console.log('✅ Organization ID:', orgData);
    const organizationId = orgData;

    // 2. Check if products exist
    console.log('\n2. Checking products...');
    const { data: products, error: productsError } = await supabase
      .from('products')
      .select('*')
      .eq('organization_id', organizationId);

    if (productsError) {
      console.log('❌ Error fetching products:', productsError.message);
      return;
    }

    console.log(`✅ Found ${products.length} products`);
    
    if (products.length === 0) {
      console.log('⚠️  No products found. Please create some products first.');
      return;
    }

    // 3. Check stock tracking status
    console.log('\n3. Checking stock tracking status...');
    const trackedProducts = products.filter(p => p.track_stock);
    const untrackedProducts = products.filter(p => !p.track_stock);
    
    console.log(`✅ Tracked products: ${trackedProducts.length}`);
    console.log(`✅ Untracked products: ${untrackedProducts.length}`);

    // 4. Test stock sync function
    console.log('\n4. Testing stock sync function...');
    const { data: syncResult, error: syncError } = await supabase.rpc('sync_stock_for_existing_invoices');
    
    if (syncError) {
      console.log('❌ Error syncing stock:', syncError.message);
    } else {
      console.log('✅ Stock sync result:', syncResult);
    }

    // 5. Check stock movements
    console.log('\n5. Checking stock movements...');
    const { data: movements, error: movementsError } = await supabase
      .from('stock_movements')
      .select('*')
      .eq('organization_id', organizationId);

    if (movementsError) {
      console.log('❌ Error fetching stock movements:', movementsError.message);
    } else {
      console.log(`✅ Found ${movements.length} stock movements`);
      
      if (movements.length > 0) {
        console.log('Recent movements:');
        movements.slice(0, 3).forEach(movement => {
          console.log(`  - ${movement.movement_type}: ${movement.quantity} (${movement.reason})`);
        });
      }
    }

    // 6. Check organization settings
    console.log('\n6. Checking organization settings...');
    const { data: settings, error: settingsError } = await supabase
      .from('organization_settings')
      .select('*')
      .eq('organization_id', organizationId);

    if (settingsError) {
      console.log('❌ Error fetching settings:', settingsError.message);
    } else {
      console.log(`✅ Organization settings:`, settings);
    }

    // 7. Test stock update for single invoice (if invoices exist)
    console.log('\n7. Checking invoices...');
    const { data: invoices, error: invoicesError } = await supabase
      .from('invoices')
      .select('*')
      .eq('organization_id', organizationId)
      .limit(1);

    if (invoicesError) {
      console.log('❌ Error fetching invoices:', invoicesError.message);
    } else if (invoices.length > 0) {
      console.log(`✅ Found ${invoices.length} invoices`);
      console.log('Testing single invoice stock update...');
      
      const { error: singleUpdateError } = await supabase.rpc('update_stock_for_single_invoice', {
        invoice_id: invoices[0].id
      });
      
      if (singleUpdateError) {
        console.log('❌ Error updating single invoice:', singleUpdateError.message);
      } else {
        console.log('✅ Single invoice stock update completed');
      }
    } else {
      console.log('⚠️  No invoices found. Create an invoice to test stock updates.');
    }

    console.log('\n🎉 Stock management system test completed!');
    console.log('\n📋 Summary:');
    console.log(`- Organization ID: ${organizationId}`);
    console.log(`- Products: ${products.length} total, ${trackedProducts.length} tracked`);
    console.log(`- Stock movements: ${movements?.length || 0}`);
    console.log(`- Invoices: ${invoices?.length || 0}`);

  } catch (error) {
    console.error('❌ Test failed:', error);
  }
}

// Run the test
testStockSystem(); 