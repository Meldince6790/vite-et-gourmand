/**
 * Exécute `work(connection)` dans une transaction MariaDB.
 * COMMIT si tout réussit, ROLLBACK si une erreur est levée.
 */
async function withTransaction(database, work) {
  const connection = await database.getConnection();

  try {
    await connection.beginTransaction();
    const result = await work(connection);
    await connection.commit();
    return result;
  } catch (error) {
    try {
      await connection.rollback();
    } catch {
      // Ne pas masquer l'erreur d'origine si le rollback échoue.
    }

    throw error;
  } finally {
    connection.release();
  }
}

module.exports = withTransaction;
