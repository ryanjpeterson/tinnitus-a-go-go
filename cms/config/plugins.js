/**
 * Files uploaded in Strapi go to the app's MinIO bucket, under strapi/, so
 * they're served and backed up with its photos and flyers.
 */
module.exports = ({ env }) => {
  const bucket = env("MINIO_BUCKET", "tagg-media");
  const scheme = env.bool("MINIO_USE_SSL", false) ? "https" : "http";
  return {
    upload: {
      config: {
        provider: "aws-s3",
        providerOptions: {
          // Same-origin: the web server proxies the bucket, so links work on every address, HTTP or HTTPS.
          baseUrl: `/${bucket}`,
          rootPath: "strapi",
          s3Options: {
            endpoint: `${scheme}://${env("MINIO_ENDPOINT", "minio")}:${env("MINIO_PORT", "9000")}`,
            region: "us-east-1",
            forcePathStyle: true,
            credentials: { accessKeyId: env("MINIO_ROOT_USER", ""), secretAccessKey: env("MINIO_ROOT_PASSWORD", "") },
            // The bucket's own policy makes it readable, not per-file ACLs.
            params: { Bucket: bucket, ACL: undefined },
          },
        },
      },
    },
  };
};
