import { DatabaseService } from '../../modules/database/database.service';

export const handleUncaughtError = (
  error: Error,
  database: DatabaseService,
): void => {
  console.log(`🆘 Uncaught exception : ${error}`);
  database.errorLog
    .create({
      data: {
        status: 0,
        method: 'uncaught',
        reason: JSON.stringify(error),
      },
      select: {
        id: true,
      },
    })
    .catch((error) => console.log(error));
};
