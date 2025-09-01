import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

const supabase = createClient(supabaseUrl, supabaseServiceKey);

console.log('🔧 Revenue Forecast Function initialized');

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  console.log(`📨 ${req.method} request received`);

  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    console.log('✅ Handling CORS preflight');
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log('📖 Reading request body...');
    const requestBody = await req.json();
    console.log('📋 Request body:', requestBody);
    
    const { organization_id, horizon = 6 } = requestBody;

    if (!organization_id) {
      console.log('❌ Missing organization_id');
      return new Response(
        JSON.stringify({ error: 'organization_id is required' }),
        { 
          status: 400, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    console.log(`🎯 Generating revenue forecast for organization ${organization_id}, horizon: ${horizon} months`);

    // Call the database function to generate forecasts
    console.log('🗃️ Calling database function generate_revenue_forecast...');
    const { data: forecasts, error: forecastError } = await supabase
      .rpc('generate_revenue_forecast', {
        org_id: organization_id,
        horizon_months: horizon
      });

    if (forecastError) {
      console.error('❌ Error calling forecast function:', forecastError);
      throw forecastError;
    }

    console.log(`📊 Received ${forecasts?.length || 0} forecast entries from database`);

    if (!forecasts || forecasts.length === 0) {
      console.log('⚠️ No forecasts generated, returning empty result');
      return new Response(
        JSON.stringify({ 
          success: true, 
          message: 'No historical data available for forecasting',
          forecasts: []
        }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    // Clear existing forecasts for this organization for future months
    const currentMonth = new Date().toISOString().slice(0, 7) + '-01';
    console.log(`🧹 Clearing existing forecasts from ${currentMonth}...`);
    
    const { error: deleteError } = await supabase
      .from('forecasts_monthly')
      .delete()
      .eq('organization_id', organization_id)
      .gte('month', currentMonth);

    if (deleteError) {
      console.error('⚠️ Error clearing old forecasts:', deleteError);
    } else {
      console.log('✅ Old forecasts cleared successfully');
    }

    // Insert new forecasts
    console.log('💾 Preparing forecast records for insertion...');
    const forecastRecords = forecasts.map((forecast: any) => ({
      organization_id: organization_id,
      month: forecast.month,
      revenue_pred: forecast.revenue_pred,
      revenue_lower: forecast.revenue_lower,
      revenue_upper: forecast.revenue_upper,
      reliability_score: forecast.reliability_score,
      method_used: forecast.method_used,
      generated_at: new Date().toISOString()
    }));

    console.log(`📥 Inserting ${forecastRecords.length} forecast records...`);
    const { error: insertError } = await supabase
      .from('forecasts_monthly')
      .insert(forecastRecords);

    if (insertError) {
      console.error('❌ Error inserting forecasts:', insertError);
      throw insertError;
    }

    console.log('✅ Successfully stored forecasts in database');

    return new Response(
      JSON.stringify({ 
        success: true,
        message: `Generated ${forecasts.length} monthly forecasts`,
        forecasts: forecastRecords
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );

  } catch (error) {
    console.error('💥 Error in generate-revenue-forecast function:', error);
    
    // Provide more detailed error information
    const errorDetails = {
      message: error.message || 'Unknown error',
      name: error.name || 'Error',
      stack: error.stack || 'No stack trace',
    };
    
    console.error('📋 Error details:', errorDetails);
    
    return new Response(
      JSON.stringify({ 
        success: false,
        error: 'Internal server error',
        details: errorDetails.message,
        timestamp: new Date().toISOString()
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});