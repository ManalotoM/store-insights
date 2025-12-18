import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
    console.warn('Supabase credentials not found in environment variables');
}

export const supabase = createClient(supabaseUrl, supabaseKey);

// Helper to save shop session
export async function saveShopSession(shop, accessToken) {
    const { data, error} = await supabase
        .from('shop_sessions')
        .upsert({ shop, access_token: accessToken })
        .select();

    if (error) {
        console.error('Error saving shop session:', error);
        throw error;
    }
    return data;
}

// Helper to get shop session
export async function getShopSession(shop) {
    const { data, error } = await supabase
        .from('shop_sessions')
        .select('*')
        .eq('shop', shop)
        .single();
    
    if (error && error.code !== 'PGRST116') { // PGRST116: No rows found
        console.error('Error retrieving shop session:', error);
        throw error;
    }

    return data;
}

// Helper to cache orders
export async function cacheOrders(shop, orders) {
    const { error } = await supabase
        .from('cached_orders')
        delete()
        .eq('shop', shop); // delete old cache
    
    if (error) console.error('Error deleting old cache:', error);

    const { data, error: insertError} = await supabase
        .from('cached_orders')
        .inster({ shop, order_data: orders });

    if (insertError) {
        console.error('Error caching orders:', insertError);
        throw insertError;

        return data;
    }

    // Helper to get cached orders
    export async function getCachedOrders(shop) {
        const { data, error } = await supabase
            .from('cached_orders')
            .select('*')
            .eq('shop', shop)
            .order('fetched_at', { ascending: false })
            .limit(1)
            .single();

        if (error && error.code !== 'PGRST116') {
            console.error('Error getting cached orders:', error);
            throw error;
        }

        return data;
    }

}