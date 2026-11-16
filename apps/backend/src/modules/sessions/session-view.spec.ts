import { ParticipationStatus, SessionParticipantRole } from '@prisma/client';
import { participationOf, seatsOf } from './session-view';

const player = (userId: string, status: ParticipationStatus) => ({
  userId,
  role: SessionParticipantRole.PLAYER,
  status,
});
const gameMaster = {
  userId: 'gm',
  role: SessionParticipantRole.GAME_MASTER,
  status: ParticipationStatus.CONFIRMED,
};

describe('seatsOf', () => {
  const participants = [
    gameMaster,
    player('a', ParticipationStatus.CONFIRMED),
    player('b', ParticipationStatus.CONFIRMED),
    player('c', ParticipationStatus.PENDING),
    player('d', ParticipationStatus.DECLINED),
  ];

  it('counts confirmed and pending players, not the game master', () => {
    expect(seatsOf(5, participants)).toEqual({
      max: 5,
      confirmed: 2,
      pending: 1,
      remaining: 3,
    });
  });

  it('has no remaining count without a limit', () => {
    expect(seatsOf(null, participants).remaining).toBeNull();
  });

  it('never returns negative remaining seats', () => {
    expect(seatsOf(1, participants).remaining).toBe(0);
  });
});

describe('participationOf', () => {
  it('returns the role and status of the user', () => {
    expect(participationOf([gameMaster], 'gm')).toEqual({
      role: SessionParticipantRole.GAME_MASTER,
      status: ParticipationStatus.CONFIRMED,
    });
  });

  it('returns null when the user does not take part', () => {
    expect(participationOf([gameMaster], 'someone')).toBeNull();
  });
});
