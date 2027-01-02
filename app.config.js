// EAS artifacts must never silently fall back to an Expo Go LAN endpoint.
module.exports=({config})=>{
  if(process.env.EAS_BUILD==='true'){
    const endpoint=process.env.EXPO_PUBLIC_API_URL;
    if(!endpoint||!endpoint.startsWith('https://')||!endpoint.replace(/\/$/,'').endsWith('/api/connect'))throw new Error('EAS builds require an HTTPS EXPO_PUBLIC_API_URL ending /api/connect. Expo Go local demo is unaffected.');
  }
  return config;
};
