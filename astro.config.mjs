import { defineConfig } from 'astro/config';

import vercel from '@astrojs/vercel';

import tailwind from '@astrojs/tailwind';

import auth from 'auth-astro';

import react from '@astrojs/react';

import alpinejs from '@astrojs/alpinejs';

// https://astro.build/config
export default defineConfig({
    output: 'server',
    adapter: vercel({
        edgeMiddleware: false
    }),
    security: {
        allowedDomains: [
            { hostname: 'top-pelis.com', protocol: 'https' },
            { hostname: 'www.top-pelis.com', protocol: 'https' },
            { hostname: '**.vercel.app', protocol: 'https' },
        ],
    },
    integrations: [tailwind(), auth(), react(), alpinejs()]
});