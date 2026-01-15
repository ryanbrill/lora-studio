import Database from 'better-sqlite3';
import path from 'path';

// Initialize sort_order for existing images and library_images
async function initializeSortOrder() {
  const dbPath = path.join(process.cwd(), 'data', 'lora-studio.db');
  const db = new Database(dbPath);

  console.log('Initializing sort_order for existing images...');

  try {
    // Get all projects to process images by project
    const projects = db.prepare('SELECT DISTINCT project_id FROM images').all() as { project_id: string }[];

    let totalImagesUpdated = 0;
    for (const { project_id } of projects) {
      // Get images for this project ordered by created_at
      const images = db.prepare(
        'SELECT id FROM images WHERE project_id = ? ORDER BY created_at ASC'
      ).all(project_id) as { id: string }[];

      // Update each image with its sort order
      const updateStmt = db.prepare('UPDATE images SET sort_order = ? WHERE id = ?');
      for (let i = 0; i < images.length; i++) {
        updateStmt.run(i, images[i].id);
        totalImagesUpdated++;
      }
    }

    console.log(`✓ Updated sort_order for ${totalImagesUpdated} project images`);

    // Get all libraries to process library_images by library
    const libraries = db.prepare('SELECT DISTINCT library_id FROM library_images').all() as { library_id: string }[];

    let totalLibraryImagesUpdated = 0;
    for (const { library_id } of libraries) {
      // Get library images for this library ordered by created_at
      const libraryImages = db.prepare(
        'SELECT id FROM library_images WHERE library_id = ? ORDER BY created_at ASC'
      ).all(library_id) as { id: string }[];

      // Update each library image with its sort order
      const updateStmt = db.prepare('UPDATE library_images SET sort_order = ? WHERE id = ?');
      for (let i = 0; i < libraryImages.length; i++) {
        updateStmt.run(i, libraryImages[i].id);
        totalLibraryImagesUpdated++;
      }
    }

    console.log(`✓ Updated sort_order for ${totalLibraryImagesUpdated} library images`);
    console.log('\nSort order initialization completed successfully!');
  } catch (error) {
    console.error('Error initializing sort order:', error);
    throw error;
  } finally {
    db.close();
  }
}

initializeSortOrder().catch(console.error);
