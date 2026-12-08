import { CronJob } from 'cron';
import * as service from '../services/queryServices';

export const deleteExpiredShares = CronJob.from({
  cronTime: '0 0 * * *',
  onTick: async () => {
    await service.deleteExpiredShareQueries();
  },
  start: false,
  timeZone: 'America/New_York',
});
