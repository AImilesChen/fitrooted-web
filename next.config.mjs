const config = {poweredByHeader:false, async redirects(){return [{source:'/privacy-policy',destination:'/privacy',permanent:true},{source:'/terms-of-service',destination:'/terms',permanent:true}]}, async headers(){return [{source:'/:path*',headers:[{key:'X-Content-Type-Options',value:'nosniff'},{key:'Referrer-Policy',value:'strict-origin-when-cross-origin'},{key:'X-Robots-Tag',value:'noindex, nofollow'},{key:'Permissions-Policy',value:'camera=(), microphone=(), geolocation=()'}]}]}};

export default config;
