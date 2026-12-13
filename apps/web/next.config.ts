import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const nextConfig: NextConfig = {
  transpilePackages: ['@talago/i18n', '@talago/notifications', '@talago/ai', '@talago/payments'],
  /**
   * PGlite وpostgres لازم يشتغلوا كـ Node packages عادية:
   * PGlite بيحمّل ملفات wasm من node_modules وقت التشغيل،
   * ولو webpack حزمها هيكسر المسارات.
   */
  serverExternalPackages: ['@electric-sql/pglite', 'drizzle-orm', 'postgres'],
  webpack: (config, { isServer }) => {
    /**
     * Next بيتعامل مع workspace packages كأنها داخل المشروع (symlink مش node_modules)،
     * فبيحزمها هي وكل dependencies بتاعتها — بما فيها PGlite/WASM.
     * هنا نجبر السيرفر إنه يستخدم نسخة Node من @talago/db بدل ما يحزمها.
     */
    if (isServer) {
      config.externals = [
        ...(Array.isArray(config.externals) ? config.externals : []),
        '@talago/db',
      ];
    }
    return config;
  },
  experimental: {
    optimizePackageImports: ['lucide-react'],
  },
};

export default createNextIntlPlugin('./src/i18n/request.ts')(nextConfig);
