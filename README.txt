cd animal_rescue/PawveraApp

# Web dev server with cleared bundler cache
npx expo start --web --clear

# Or Expo Go / QR code with cleared cache
npx expo start --clear


3. Supabase CLI (Edge Function & Secrets)

npx supabase login
npx supabase link --project-ref wzzkawlnjxwnnziamqab
npx supabase secrets set GEMINI_API_KEY="YOUR_GEMINI_API_KEY"
npx supabase functions deploy triage-injury
