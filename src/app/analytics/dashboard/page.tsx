import Link from 'next/link';
import { topEngaged } from '@/lib/user-store';
import { loadFreshSearches } from '../fresh';
import { loadConsole } from '../load';
import { Unavailable } from '../ui';
import { growth, paths } from './paths';
import { dayLabel, pageReport } from './report';
import StudyProgress from './StudyProgress';
import Pulse from './Pulse';
import ReaderDesk from './ReaderDesk';
import css from './desk.module.css';

export const dynamic = 'force-dynamic';

export default async function Dashboard() {
  const [data, accounts, fresh] = await Promise.all([loadConsole(), topEngaged(8).catch(() => null), loadFreshSearches(400)]);
  if (!data?.days.length) return <Unavailable />;
  const recent = paths(data.allSessions, data.generatedAt, data.askAnswers);
  const from = Math.max(data.trailStart, data.generatedAt - 30 * 86400000);
  const top = pageReport(data.activityDays, 7).mostRead.slice(0, 6);
  return (
    <>
    <Pulse data={data} fresh={fresh} />
    <StudyProgress days={data.activityDays} />
    <div className={css.desk}>
      <ReaderDesk
        rows={recent}
        trend={growth(data)}
        top={top}
        since={dayLabel(new Date(from).toISOString().slice(0, 10))}
      >
        <section>
          <div className={css.heading}>
            <h2>Signed-in readers</h2>
            <Link prefetch={false} href="/analytics/people">
              People →
            </Link>
          </div>
          <p className={css.hint}>
            Account totals since signup. Searches in the visit log are anonymous and cannot be attributed to these
            names.
          </p>
          {accounts?.map((a) => (
            <div className={css.account} key={a.username}>
              <strong>{a.username}</strong>
              <span>
                {a.readSec < 60 ? a.readSec + 's' : Math.floor(a.readSec / 60) + ' min'} reading · {a.searches}{' '}
                distinct {a.searches === 1 ? 'search' : 'searches'} · {a.idioms} saved
              </span>
            </div>
          ))}
          {!accounts?.length && (
            <p className={css.hint}>
              {accounts ? 'No account activity recorded.' : 'Account totals are unavailable.'}
            </p>
          )}
        </section>
      </ReaderDesk>
    </div>
    </>
  );
}
