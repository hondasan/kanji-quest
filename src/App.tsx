import React, { useCallback, useEffect, useRef, useState } from 'react';
import { EncyclopediaScreen } from './screens/EncyclopediaScreen';
import { HomeScreen } from './screens/HomeScreen';
import { P2PBattleScreen } from './screens/P2PBattleScreen';
import { P2PLobbyScreen } from './screens/P2PLobbyScreen';
import { ResultScreen } from './screens/ResultScreen';
import { SoloBattleScreen } from './screens/SoloBattleScreen';
import type {
  BattleSummary,
  ChestReward,
  HandicapConfig,
  P2PMessage,
  P2PMode,
  P2PRole,
  PlayerSaveData,
  ScreenRoute,
  SlashStyleId,
} from './types/game';
import { generateP2PQuestionIds } from './utils/gameLogic';
import { normalizeRoomCode, P2PClient } from './utils/p2p';
import { sound } from './utils/sound';
import {
  claimChestReward,
  claimDailyMission,
  equipOrUnlockSlash,
  loadSaveData,
  updateHandicapInSave,
  updateMutedInSave,
  updatePlayerNameInSave,
} from './utils/storage';

interface ActiveP2PSession {
  role: P2PRole;
  mode: P2PMode;
  roomCode: string;
  seed: number;
  questionIds: string[];
  startAt: number;
  playerName: string;
  opponentName: string;
  playerHandicap: HandicapConfig;
  opponentHandicap: HandicapConfig;
}

export const App: React.FC = () => {
  const [save, setSave] = useState<PlayerSaveData>(() => {
    const loaded = loadSaveData();
    sound.setMuted(loaded.muted);
    return loaded;
  });

  const p2pClientRef = useRef<P2PClient | null>(null);
  if (!p2pClientRef.current) {
    p2pClientRef.current = new P2PClient();
  }
  const client = p2pClientRef.current;

  const [route, setRoute] = useState<ScreenRoute>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const roomParam = params.get('room');
      if (roomParam) {
        return { name: 'p2p-lobby', initialRoomCode: normalizeRoomCode(roomParam) };
      }
    }
    return { name: 'home' };
  });

  const [lastSoloStageId, setLastSoloStageId] = useState<string>('stage-1');
  const [lastP2PSession, setLastP2PSession] = useState<ActiveP2PSession | null>(null);
  const [rematchStatus, setRematchStatus] = useState<'idle' | 'waiting' | 'requested'>(
    'idle',
  );
  const [myRematchRequested, setMyRematchRequested] = useState(false);

  // アンマウント時にP2Pクリーンアップ
  useEffect(() => {
    return () => {
      client.destroy();
    };
  }, [client]);

  const handleToggleMute = useCallback(() => {
    setSave((prev) => {
      const next = updateMutedInSave(prev, !prev.muted);
      sound.setMuted(next.muted);
      return next;
    });
  }, []);

  const handleUpdateHandicap = useCallback((handicap: HandicapConfig) => {
    setSave((prev) => updateHandicapInSave(prev, handicap));
  }, []);

  const handleUpdatePlayerName = useCallback((name: string) => {
    setSave((prev) => updatePlayerNameInSave(prev, name));
  }, []);

  const handleClaimMission = useCallback((missionId: string) => {
    setSave((prev) => {
      const res = claimDailyMission(prev, missionId);
      if (!res) return prev;
      if (res.leveledUp) sound.playLevelUp();
      else sound.playCoin();
      return res.next;
    });
  }, []);

  const handleSelectSlash = useCallback((slashId: SlashStyleId) => {
    setSave((prev) => {
      const res = equipOrUnlockSlash(prev, slashId);
      if (!res) return prev;
      if (res.purchased) sound.playSkill();
      else sound.playSelect();
      return res.next;
    });
  }, []);

  const handleClaimChest = useCallback(
    (reward: ChestReward) => {
      const res = claimChestReward(save, reward);
      setSave(res.next);
      return { leveledUp: res.leveledUp, newLevel: res.newLevel };
    },
    [save],
  );

  const startRematchAsHost = useCallback(
    (session: ActiveP2PSession) => {
      const seed = Math.floor(Math.random() * 1_000_000_000) + 1;
      const questionIds = generateP2PQuestionIds(
        seed,
        session.mode === 'score' ? 35 : 24,
      );
      const startAt = Date.now() + 500;
      const nextSession: ActiveP2PSession = {
        ...session,
        seed,
        questionIds,
        startAt,
      };
      client.send({
        type: 'MATCH_START',
        mode: session.mode,
        seed,
        questionIds,
        startAt,
      });
      setLastP2PSession(nextSession);
      setRematchStatus('idle');
      setMyRematchRequested(false);
      setRoute({ name: 'p2p-battle', ...nextSession });
    },
    [client],
  );

  // ResultScreen 中の P2P REMATCH_REQUEST / MATCH_START 待ち受け
  useEffect(() => {
    if (route.name !== 'result' || !lastP2PSession) return;
    const isP2PResult =
      route.summary.mode === 'p2p-hp' || route.summary.mode === 'p2p-score';
    if (!isP2PResult) return;

    client.setCallbacks({
      onMessage: (msg: P2PMessage) => {
        if (msg.type === 'REMATCH_REQUEST') {
          if (myRematchRequested && lastP2PSession.role === 'host') {
            startRematchAsHost(lastP2PSession);
          } else {
            setRematchStatus('requested');
          }
          return;
        }
        if (msg.type === 'MATCH_START' && lastP2PSession.role === 'guest') {
          const nextSession: ActiveP2PSession = {
            ...lastP2PSession,
            mode: msg.mode,
            seed: msg.seed,
            questionIds: msg.questionIds,
            startAt: msg.startAt,
          };
          setLastP2PSession(nextSession);
          setRematchStatus('idle');
          setMyRematchRequested(false);
          setRoute({ name: 'p2p-battle', ...nextSession });
        }
      },
    });
  }, [route, lastP2PSession, myRematchRequested, client, startRematchAsHost]);

  const handleGoHome = useCallback(() => {
    client.destroy();
    setLastP2PSession(null);
    setRematchStatus('idle');
    setMyRematchRequested(false);
    // ?room= クエリを除去
    if (typeof window !== 'undefined' && window.location.search.includes('room=')) {
      window.history.replaceState({}, '', window.location.pathname);
    }
    setRoute({ name: 'home' });
  }, [client]);

  const handleFinishBattle = useCallback((summary: BattleSummary) => {
    setRematchStatus('idle');
    setMyRematchRequested(false);
    setRoute({ name: 'result', summary });
  }, []);

  const handleRetryFromResult = useCallback(
    (summary: BattleSummary) => {
      if (summary.mode === 'solo') {
        setRoute({ name: 'solo', stageId: summary.stageId ?? lastSoloStageId });
        return;
      }
      if (summary.mode === 'dojo') {
        setRoute({ name: 'dojo' });
        return;
      }
      if (summary.mode === 'endless') {
        setRoute({ name: 'endless' });
        return;
      }
      if (lastP2PSession) {
        if (rematchStatus === 'requested' && lastP2PSession.role === 'host') {
          startRematchAsHost(lastP2PSession);
          return;
        }
        setMyRematchRequested(true);
        setRematchStatus('waiting');
        client.send({ type: 'REMATCH_REQUEST' });
        return;
      }
      setRoute({ name: 'p2p-lobby' });
    },
    [lastSoloStageId, lastP2PSession, rematchStatus, startRematchAsHost, client],
  );

  if (route.name === 'home') {
    return (
      <HomeScreen
        save={save}
        onStartSolo={(stageId) => {
          setLastSoloStageId(stageId);
          setRoute({ name: 'solo', stageId });
        }}
        onStartDojo={() => setRoute({ name: 'dojo' })}
        onStartEndless={() => setRoute({ name: 'endless' })}
        onOpenP2PLobby={() => setRoute({ name: 'p2p-lobby' })}
        onOpenEncyclopedia={() => setRoute({ name: 'encyclopedia' })}
        onToggleMute={handleToggleMute}
        onClaimMission={handleClaimMission}
        onSelectSlash={handleSelectSlash}
      />
    );
  }

  if (route.name === 'solo') {
    return (
      <SoloBattleScreen
        mode="solo"
        stageId={route.stageId}
        save={save}
        onUpdateSave={setSave}
        onToggleMute={handleToggleMute}
        onFinish={handleFinishBattle}
        onExit={handleGoHome}
      />
    );
  }

  if (route.name === 'dojo') {
    return (
      <SoloBattleScreen
        mode="dojo"
        save={save}
        onUpdateSave={setSave}
        onToggleMute={handleToggleMute}
        onFinish={handleFinishBattle}
        onExit={handleGoHome}
      />
    );
  }

  if (route.name === 'endless') {
    return (
      <SoloBattleScreen
        mode="endless"
        save={save}
        onUpdateSave={setSave}
        onToggleMute={handleToggleMute}
        onFinish={handleFinishBattle}
        onExit={handleGoHome}
      />
    );
  }

  if (route.name === 'p2p-lobby') {
    return (
      <P2PLobbyScreen
        client={client}
        save={save}
        initialRoomCode={route.initialRoomCode}
        onUpdatePlayerName={handleUpdatePlayerName}
        onUpdateHandicap={handleUpdateHandicap}
        onMatchStart={(session) => {
          setLastP2PSession(session);
          setRematchStatus('idle');
          setMyRematchRequested(false);
          setRoute({ name: 'p2p-battle', ...session });
        }}
        onBack={handleGoHome}
      />
    );
  }

  if (route.name === 'p2p-battle') {
    return (
      <P2PBattleScreen
        client={client}
        role={route.role}
        mode={route.mode}
        roomCode={route.roomCode}
        seed={route.seed}
        questionIds={route.questionIds}
        playerName={route.playerName}
        opponentName={route.opponentName}
        playerHandicap={route.playerHandicap}
        opponentHandicap={route.opponentHandicap}
        save={save}
        onUpdateSave={setSave}
        onToggleMute={handleToggleMute}
        onFinish={handleFinishBattle}
        onExit={handleGoHome}
      />
    );
  }

  if (route.name === 'result') {
    return (
      <ResultScreen
        summary={route.summary}
        save={save}
        onClaimChest={handleClaimChest}
        onRetry={() => handleRetryFromResult(route.summary)}
        onHome={handleGoHome}
        onOpenEncyclopedia={() => setRoute({ name: 'encyclopedia' })}
        rematchStatus={rematchStatus}
      />
    );
  }

  return <EncyclopediaScreen save={save} onBack={handleGoHome} />;
};

export default App;
