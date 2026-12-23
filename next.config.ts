import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  async headers() {
    // The payment page opens a payment window on its own. It must never be framed by another site,
    // and its address carries the one-time payment token, so it must not leak through Referer.
    return [
      {
        source: "/pay/:path*",
        headers: [
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "no-referrer" },
        ],
      },
    ];
  },
  images: {
    // Tenant-uploaded images are now all stored in S3 and served as presigned URLs. The Cloudinary
    // host below is LEGACY only: older item images saved before the S3 move may still hold
    // res.cloudinary.com URLs in production, so keep it until that data is migrated. S3 URLs are served as virtual-hosted
    // style URLs (https://{bucket}.s3.{region}.amazonaws.com/...). Exact hostname, matching how
    // the Cloudinary entry above is also exact — if the bucket or region ever changes (see
    // server/src/core/aws/config.ts's AWS_S3_BUCKET/AWS_REGION), update this too.
    remotePatterns: [
      { protocol: "https", hostname: "res.cloudinary.com" },
      { protocol: "https", hostname: "busiman-prod-files.s3.ap-south-1.amazonaws.com" },
    ],
  },
};

export default nextConfig;
