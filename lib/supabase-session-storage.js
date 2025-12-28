// lib/supabase-session-storage.js
import { Session } from "@shopify/shopify-api";
import { supabase } from "./supabase.js";

export class SupabaseSessionStorage {
  async storeSession(session) {
    const sessionData = {
      id: session.id,
      shop: session.shop,
      state: session.state,
      is_online: session.isOnline,
      scope: session.scope,
      expires: session.expires ? session.expires.toISOString() : null,
      access_token: session.accessToken,
      online_access_info: session.onlineAccessInfo || null,
    };

    const { error } = await supabase
      .from('sessions')
      .upsert(sessionData, { onConflict: 'id' });

    if (error) {
      console.error('Error storing session:', error);
      throw error;
    }

    return true;
  }

  async loadSession(id) {
    const { data, error } = await supabase
      .from('sessions')
      .select('*')
      .eq('id', id)
      .single();

    if (error && error.code !== 'PGRST116') {
      console.error('Error loading session:', error);
      return undefined;
    }

    if (!data) return undefined;

    return new Session({
      id: data.id,
      shop: data.shop,
      state: data.state,
      isOnline: data.is_online,
      scope: data.scope,
      expires: data.expires ? new Date(data.expires) : undefined,
      accessToken: data.access_token,
      onlineAccessInfo: data.online_access_info,
    });
  }

  async deleteSession(id) {
    const { error } = await supabase
      .from('sessions')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Error deleting session:', error);
      throw error;
    }

    return true;
  }

  async deleteSessions(ids) {
    const { error } = await supabase
      .from('sessions')
      .delete()
      .in('id', ids);

    if (error) {
      console.error('Error deleting sessions:', error);
      throw error;
    }

    return true;
  }

  async findSessionsByShop(shop) {
    const { data, error } = await supabase
      .from('sessions')
      .select('*')
      .eq('shop', shop);

    if (error) {
      console.error('Error finding sessions:', error);
      return [];
    }

    return data.map(row => new Session({
      id: row.id,
      shop: row.shop,
      state: row.state,
      isOnline: row.is_online,
      scope: row.scope,
      expires: row.expires ? new Date(row.expires) : undefined,
      accessToken: row.access_token,
      onlineAccessInfo: row.online_access_info,
    }));
  }
}