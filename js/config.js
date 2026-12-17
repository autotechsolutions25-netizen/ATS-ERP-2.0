// =========================================================================
// 1. SUPABASE CONFIGURATION & GLOBAL STATE
// =========================================================================
const SUPABASE_URL = 'https://tryrdgbfbwksbifbhplx.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_ZZOaaroysVmrCsKBvZtn1w_oyqLClxq';
const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Global State
let currentTCode = 'DASH01';
let cachedDeals = [];
let cachedParties = [];

// Common Helper: Format Indian Rupee
const formatINR = (num) => {
    return '₹' + Number(num || 0).toLocaleString('en-IN', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
};
