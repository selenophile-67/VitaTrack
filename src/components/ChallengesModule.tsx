import React, { useEffect, useMemo, useState } from 'react';
import { Heart, Plus, RefreshCw, Trash2, Trophy, Users } from 'lucide-react';
import { getDateOffsetStr, getTodayDateStr } from '../lib/personalization';
import {
  cheerChallengeMember,
  createChallengeGroup,
  deleteChallengeGroup,
  joinChallengeGroup,
  leaveChallengeGroup,
  subscribeChallengeMembers,
  updateChallengeProgress,
} from '../lib/firestoreService';
import type {
  ChallengeGroup,
  ChallengeMember,
  ChallengeMetricType,
  DailyLog,
  UserProfile,
} from '../types/wellness';

interface ChallengesModuleProps {
  profile: UserProfile;
  challenges: ChallengeGroup[];
  allLogs: DailyLog[];
}

export const ChallengesModule: React.FC<ChallengesModuleProps> = ({
  profile,
  challenges,
  allLogs,
}) => {
  const [selectedId, setSelectedId] = useState<string | null>(
    challenges[0]?.challengeId || null
  );
  const [members, setMembers] = useState<ChallengeMember[]>([]);

  // Create group state
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState('Weekend Walk Club');
  const [description, setDescription] = useState('Let us hit 35,000 steps together this week!');
  const [metricType, setMetricType] = useState<ChallengeMetricType>('steps');
  const [targetValue, setTargetValue] = useState('35000');
  const [visibility, setVisibility] = useState<'public' | 'group'>('public');
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [statusNote, setStatusNote] = useState('');

  useEffect(() => {
    if (!selectedId && challenges.length > 0) {
      setSelectedId(challenges[0].challengeId);
    }
  }, [challenges, selectedId]);

  useEffect(() => {
    if (!selectedId) {
      setMembers([]);
      return;
    }
    return subscribeChallengeMembers(selectedId, setMembers);
  }, [selectedId]);

  const selectedChallenge = useMemo(
    () => challenges.find((c) => c.challengeId === selectedId) || null,
    [challenges, selectedId]
  );

  const computeMyMetricForChallenge = (ch: ChallengeGroup): number => {
    const periodLogs = allLogs.filter(
      (l) => l.date >= ch.startDate && l.date <= ch.endDate
    );
    return periodLogs.reduce((sum, l) => {
      if (ch.metricType === 'steps') return sum + l.steps;
      if (ch.metricType === 'activeMinutes') return sum + l.activeMinutes;
      if (ch.metricType === 'yogaMinutes') return sum + l.yogaMinutes;
      return sum + l.waterMl;
    }, 0);
  };

  const myMembership = useMemo(
    () => members.find((m) => m.uid === profile.uid) || null,
    [members, profile.uid]
  );

  const handleCreateChallenge = async (e: React.FormEvent) => {
    e.preventDefault();
    const startDate = getTodayDateStr();
    const endDate = getDateOffsetStr(6);
    const code = Math.random().toString(36).slice(2, 8).toUpperCase();
    const firstName = profile.fullName.split(' ')[0] || 'Member';

    const newId = await createChallengeGroup({
      title,
      description,
      metricType,
      targetValue: Number(targetValue) || 10000,
      startDate,
      endDate,
      visibility,
      joinCode: code,
      createdBy: profile.uid,
      creatorName: firstName,
    });

    await joinChallengeGroup(newId, {
      uid: profile.uid,
      displayName: firstName,
      currentValue: 0,
      cheerCount: 0,
      statusNote: 'Started this challenge!',
      isPublicMember: true,
      joinedAt: new Date().toISOString(),
    });

    setSelectedId(newId);
    setShowCreate(false);
  };

  const handleJoinSelected = async () => {
    if (!selectedChallenge) return;
    const myVal = computeMyMetricForChallenge(selectedChallenge);
    await joinChallengeGroup(selectedChallenge.challengeId, {
      uid: profile.uid,
      displayName: profile.fullName.split(' ')[0] || 'Member',
      currentValue: myVal,
      cheerCount: 0,
      statusNote: statusNote.trim() || 'Excited to join!',
      isPublicMember: true,
      joinedAt: new Date().toISOString(),
    });
    setStatusNote('');
  };

  const handleJoinByCode = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = joinCodeInput.trim().toUpperCase();
    const found = challenges.find((c) => c.joinCode === code);
    if (!found) return;
    setSelectedId(found.challengeId);
    await joinChallengeGroup(found.challengeId, {
      uid: profile.uid,
      displayName: profile.fullName.split(' ')[0] || 'Member',
      currentValue: computeMyMetricForChallenge(found),
      cheerCount: 0,
      statusNote: 'Joined via invite code',
      isPublicMember: true,
      joinedAt: new Date().toISOString(),
    });
    setJoinCodeInput('');
  };

  const handleSyncMyProgress = async () => {
    if (!selectedChallenge || !myMembership) return;
    const nextVal = computeMyMetricForChallenge(selectedChallenge);
    await updateChallengeProgress(selectedChallenge.challengeId, profile.uid, {
      currentValue: nextVal,
      statusNote: statusNote.trim() || myMembership.statusNote,
    });
    setStatusNote('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            Friends &amp; Weekly Fitness Challenges
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Create groups, join weekly challenges, sync progress, and cheer friends on
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <form onSubmit={handleJoinByCode} className="flex items-center gap-1.5">
            <input
              type="text"
              value={joinCodeInput}
              onChange={(e) => setJoinCodeInput(e.target.value)}
              placeholder="Invite code..."
              className="w-28 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs uppercase font-mono"
            />
            <button
              type="submit"
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium"
            >
              Join Code
            </button>
          </form>

          <button
            type="button"
            onClick={() => setShowCreate((v) => !v)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create Challenge</span>
          </button>
        </div>
      </div>

      {showCreate && (
        <form
          onSubmit={handleCreateChallenge}
          className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4"
        >
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            New Weekly Group Challenge
          </h3>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Challenge Title
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Metric
              </label>
              <select
                value={metricType}
                onChange={(e) => setMetricType(e.target.value as ChallengeMetricType)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              >
                <option value="steps">Steps</option>
                <option value="activeMinutes">Active Minutes</option>
                <option value="yogaMinutes">Yoga Minutes</option>
                <option value="waterMl">Hydration (ml)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                7-Day Target
              </label>
              <input
                type="number"
                min={1}
                value={targetValue}
                onChange={(e) => setTargetValue(e.target.value)}
                required
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Visibility
              </label>
              <select
                value={visibility}
                onChange={(e) => setVisibility(e.target.value as 'public' | 'group')}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
              >
                <option value="public">Public Community</option>
                <option value="group">Friends Invite Group</option>
              </select>
            </div>
          </div>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Short motivation description"
            required
            className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
          />
          <button
            type="submit"
            className="px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
          >
            Launch 7-Day Challenge
          </button>
        </form>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Challenge List */}
        <div className="lg:col-span-5 space-y-3">
          {challenges.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 text-center space-y-3">
              <Users className="w-8 h-8 text-emerald-500 mx-auto" />
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                No active challenges yet
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Create the first weekly group challenge and invite friends with your group code.
              </p>
              <button
                type="button"
                onClick={() => setShowCreate(true)}
                className="px-4 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
              >
                Start a Challenge
              </button>
            </div>
          ) : (
            challenges.map((ch) => {
              const isSelected = ch.challengeId === selectedId;
              return (
                <button
                  key={ch.challengeId}
                  type="button"
                  onClick={() => setSelectedId(ch.challengeId)}
                  className={`w-full text-left p-4 rounded-2xl border transition-colors space-y-1.5 ${
                    isSelected
                      ? 'border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/25'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {ch.title}
                    </p>
                    <span className="text-[11px] font-mono text-slate-500">
                      Code: {ch.joinCode}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400">{ch.description}</p>
                  <p className="text-[11px] text-slate-500 tabular-nums">
                    Goal: {ch.targetValue.toLocaleString()} {ch.metricType} · {ch.startDate} to {ch.endDate} · By {ch.creatorName}
                  </p>
                </button>
              );
            })
          )}
        </div>

        {/* Active Leaderboard */}
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
          {!selectedChallenge ? (
            <p className="text-xs text-slate-500 py-8 text-center">
              Select or create a challenge to view group leaderboard and send cheers.
            </p>
          ) : (
            <>
              <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
                <div>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                    <Trophy className="w-4 h-4 text-amber-500" />
                    <span>{selectedChallenge.title}</span>
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Share code <strong className="font-mono">{selectedChallenge.joinCode}</strong> with friends · Target {selectedChallenge.targetValue.toLocaleString()} {selectedChallenge.metricType}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {selectedChallenge.createdBy === profile.uid && (
                    <button
                      type="button"
                      onClick={() => deleteChallengeGroup(selectedChallenge.challengeId)}
                      className="p-2 rounded-lg border border-rose-200 dark:border-rose-900 text-rose-600 text-xs"
                      title="Delete challenge"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={statusNote}
                  onChange={(e) => setStatusNote(e.target.value)}
                  placeholder="Share a quick motivation note..."
                  className="flex-1 min-w-[180px] px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                />
                {!myMembership ? (
                  <button
                    type="button"
                    onClick={handleJoinSelected}
                    className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                  >
                    Join Challenge
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={handleSyncMyProgress}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Sync My Progress</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => leaveChallengeGroup(selectedChallenge.challengeId, profile.uid)}
                      className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs"
                    >
                      Leave
                    </button>
                  </>
                )}
              </div>

              <div className="space-y-3">
                {members.map((m, idx) => {
                  const pct = Math.min(
                    100,
                    Math.round((m.currentValue / selectedChallenge.targetValue) * 100)
                  );
                  return (
                    <div
                      key={m.uid}
                      className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                            #{idx + 1} {m.displayName} {m.uid === profile.uid ? '(You)' : ''}
                          </p>
                          {m.statusNote && (
                            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                              “{m.statusNote}”
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <span className="text-xs font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                            {m.currentValue.toLocaleString()} ({pct}%)
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              cheerChallengeMember(
                                selectedChallenge.challengeId,
                                m.uid,
                                m.cheerCount + 1
                              )
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 text-xs font-medium text-rose-700 dark:text-rose-300 hover:bg-rose-100"
                          >
                            <Heart className="w-3 h-3" />
                            <span className="tabular-nums">{m.cheerCount}</span>
                          </button>
                        </div>
                      </div>
                      <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                        <div
                          className="h-full bg-emerald-500 rounded-full"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
                {members.length === 0 && (
                  <p className="text-xs text-slate-500 py-4 text-center">
                    No participants yet. Click Join Challenge to appear on the leaderboard!
                  </p>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
