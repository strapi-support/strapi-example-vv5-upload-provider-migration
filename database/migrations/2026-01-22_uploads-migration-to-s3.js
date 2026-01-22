module.exports = {
  async up(knex) {
    // NOTE: This migration file will only run once when Strapi is started, a record of it's run is kept in the database under the `strapi_migrations` table.
    // If you need to run it again on the next reboot, you will need to manually delete the record from that table.

    let AWS_BUCKET = process.env.AWS_BUCKET; // or set it statically
    let AWS_REGION = process.env.AWS_REGION; // or set it statically
    let Provider = "aws-s3";

    // Migrate the provider column from local to aws-s3 for all existing uploads
    await knex.raw(`
      update files 
      set provider = replace (provider, 'local', '${Provider}') 
      where provider is not null;
    `);

    // Update all URLs to point to the new S3 URL using replace
    await knex.raw(`
      update files 
      set url =
        replace(
          url, 
          '/uploads', 
          'https://' || '${AWS_BUCKET}' || '.s3.' || '${AWS_REGION}' || '.amazonaws.com'
        )
      where url is not null;
    `);

    // Update all the nested JSON URL references in the 'formats' field
    await knex.raw(`
      update files 
      set formats =
        replace(
          formats::text, 
          '/uploads', 
          'https://' || '${AWS_BUCKET}' || '.s3.' || '${AWS_REGION}' || '.amazonaws.com'
        )::jsonb
      where formats is not null;
    `);

    // If you have directly referenced uploads in a content-type you will need to know the content-type table and column names to update them similarly.
    // As an example if you have an articles content-type with an image directly linked in a body field it would look like:
    // await knex.raw(`
    //   update articles
    //   set body =
    //     replace(
    //       body,
    //       '/uploads',
    //       'https://${AWS_BUCKET}.s3.${AWS_REGION}.amazonaws.com'
    //     )
    //   where body is not null;
    // `);
  },
};
