-- Distinguish a player removed by the game master (REMOVED) from a
-- participation cancelled with its session (CANCELLED).
ALTER TYPE "ParticipationStatus" ADD VALUE 'REMOVED';
