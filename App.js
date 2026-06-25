import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Audio } from 'expo-av';
import {
  Animated,
  SafeAreaView,
  StyleSheet,
  Text,
  View,
  Pressable,
  Dimensions,
  ScrollView,
  Easing,
  TextInput,
} from 'react-native';
import Svg, { Circle, Line, Polygon, Rect, Text as SvgText } from 'react-native-svg';
import { APP_CONFIG } from './src/config/appConfig';
import { LOCAL_DB_KEYS, localDb } from './src/services/localDb';

const GRID_SIZE = 15;
const OUTER_PATH_LENGTH = 52;
const MAIN_PATH_STEPS = 51;
const HOME_LANE_LENGTH = 6;
const FINISH_PROGRESS = MAIN_PATH_STEPS + HOME_LANE_LENGTH;
const TOKENS_PER_PLAYER = 4;
const BOARD_VIEWBOX_SIZE = 300;
const BOARD_CELL_UNIT = BOARD_VIEWBOX_SIZE / GRID_SIZE;
const SAFE_CELLS = [3, 11, 16, 24, 29, 37, 42, 50];
const MODE_OPTIONS = [
  { key: 'computer', label: 'Vs Computer' },
  { key: 'local', label: 'Local Multiplayer' },
];
const PLAYER_COUNT_OPTIONS = [2, 3, 4];
const COLOR_PRESETS = [
  { key: 'green', label: 'Green', color: '#16a34a', startIndex: 42, yardIndex: 0, laneIndex: 3 },
  { key: 'yellow', label: 'Yellow', color: '#facc15', startIndex: 3, yardIndex: 1, laneIndex: 0 },
  { key: 'blue', label: 'Blue', color: '#2563eb', startIndex: 16, yardIndex: 2, laneIndex: 1 },
  { key: 'red', label: 'Red', color: '#ef4444', startIndex: 29, yardIndex: 3, laneIndex: 2 },
];
const SOUND_URLS = {
  start: 'https://actions.google.com/sounds/v1/cartoon/clang_and_wobble.ogg',
  roll: 'https://actions.google.com/sounds/v1/foley/dice_roll.ogg',
  move: 'https://actions.google.com/sounds/v1/cartoon/pop.ogg',
  capture: 'https://actions.google.com/sounds/v1/cartoon/wood_plank_flicks.ogg',
};

const OUTER_PATH = [
  { x: 6, y: 0 },
  { x: 7, y: 0 },
  { x: 8, y: 0 },
  { x: 8, y: 1 },
  { x: 8, y: 2 },
  { x: 8, y: 3 },
  { x: 8, y: 4 },
  { x: 8, y: 5 },
  { x: 9, y: 6 },
  { x: 10, y: 6 },
  { x: 11, y: 6 },
  { x: 12, y: 6 },
  { x: 13, y: 6 },
  { x: 14, y: 6 },
  { x: 14, y: 7 },
  { x: 14, y: 8 },
  { x: 13, y: 8 },
  { x: 12, y: 8 },
  { x: 11, y: 8 },
  { x: 10, y: 8 },
  { x: 9, y: 8 },
  { x: 8, y: 9 },
  { x: 8, y: 10 },
  { x: 8, y: 11 },
  { x: 8, y: 12 },
  { x: 8, y: 13 },
  { x: 8, y: 14 },
  { x: 7, y: 14 },
  { x: 6, y: 14 },
  { x: 6, y: 13 },
  { x: 6, y: 12 },
  { x: 6, y: 11 },
  { x: 6, y: 10 },
  { x: 6, y: 9 },
  { x: 5, y: 8 },
  { x: 4, y: 8 },
  { x: 3, y: 8 },
  { x: 2, y: 8 },
  { x: 1, y: 8 },
  { x: 0, y: 8 },
  { x: 0, y: 7 },
  { x: 0, y: 6 },
  { x: 1, y: 6 },
  { x: 2, y: 6 },
  { x: 3, y: 6 },
  { x: 4, y: 6 },
  { x: 5, y: 6 },
  { x: 6, y: 5 },
  { x: 6, y: 4 },
  { x: 6, y: 3 },
  { x: 6, y: 2 },
  { x: 6, y: 1 },
];

const HOME_LANES = [
  [
    { x: 7, y: 1 },
    { x: 7, y: 2 },
    { x: 7, y: 3 },
    { x: 7, y: 4 },
    { x: 7, y: 5 },
    { x: 7, y: 6 },
  ],
  [
    { x: 13, y: 7 },
    { x: 12, y: 7 },
    { x: 11, y: 7 },
    { x: 10, y: 7 },
    { x: 9, y: 7 },
    { x: 8, y: 7 },
  ],
  [
    { x: 7, y: 13 },
    { x: 7, y: 12 },
    { x: 7, y: 11 },
    { x: 7, y: 10 },
    { x: 7, y: 9 },
    { x: 7, y: 8 },
  ],
  [
    { x: 1, y: 7 },
    { x: 2, y: 7 },
    { x: 3, y: 7 },
    { x: 4, y: 7 },
    { x: 5, y: 7 },
    { x: 6, y: 7 },
  ],
];

const HOME_YARDS = [
  [
    { x: 2, y: 2 },
    { x: 4, y: 2 },
    { x: 2, y: 4 },
    { x: 4, y: 4 },
  ],
  [
    { x: 11, y: 2 },
    { x: 13, y: 2 },
    { x: 11, y: 4 },
    { x: 13, y: 4 },
  ],
  [
    { x: 11, y: 11 },
    { x: 13, y: 11 },
    { x: 11, y: 13 },
    { x: 13, y: 13 },
  ],
  [
    { x: 2, y: 11 },
    { x: 4, y: 11 },
    { x: 2, y: 13 },
    { x: 4, y: 13 },
  ],
];

const STAR_CELLS = [
  { x: 12, y: 6 },
  { x: 6, y: 2 },
  { x: 8, y: 12 },
  { x: 2, y: 8 },
];

const ARROW_CELLS = [
  { x: 0, y: 7, label: '➜', color: '#16a34a' },
  { x: 7, y: 0, label: '⬇', color: '#ca8a04' },
  { x: 14, y: 7, label: '⬅', color: '#2563eb' },
  { x: 7, y: 14, label: '⬆', color: '#dc2626' },
];

const getBoardCellOrigin = (x, y) => ({
  x: x * BOARD_CELL_UNIT,
  y: y * BOARD_CELL_UNIT,
});

const getBoardCellCenter = (x, y) => ({
  x: (x + 0.5) * BOARD_CELL_UNIT,
  y: (y + 0.5) * BOARD_CELL_UNIT,
});

const getTokenOffset = (index, tokenSize) => {
  const spread = tokenSize * 0.34;
  const offsets = [
    { x: -spread, y: -spread },
    { x: spread, y: -spread },
    { x: -spread, y: spread },
    { x: spread, y: spread },
  ];

  return offsets[index] || { x: 0, y: 0 };
};

const buildPlayers = (mode, playerCount, colorKeys) =>
  colorKeys.slice(0, playerCount).map((colorKey, index) => {
    const preset = COLOR_PRESETS.find((item) => item.key === colorKey) || COLOR_PRESETS[index];

    return {
      ...preset,
      isComputer: mode === 'computer' && index > 0,
      displayLabel: mode === 'computer' ? (index === 0 ? 'You' : `Computer ${index}`) : `Player ${index + 1}`,
      tokens: Array(TOKENS_PER_PLAYER).fill(-1),
    };
  });

const getBoardPosition = (player, progress) => {
  if (progress < 0 || progress > FINISH_PROGRESS) {
    return null;
  }

  if (progress < MAIN_PATH_STEPS) {
    return {
      kind: 'outer',
      index: (player.startIndex + progress) % OUTER_PATH_LENGTH,
    };
  }

  if (progress < FINISH_PROGRESS) {
    return {
      kind: 'home',
      index: progress - MAIN_PATH_STEPS,
    };
  }

  return null;
};

const canMoveToken = (progress, roll) => {
  if (progress === FINISH_PROGRESS) {
    return false;
  }

  if (progress === -1) {
    return roll === 6;
  }

  return progress + roll <= FINISH_PROGRESS;
};

const getMovableTokens = (tokens, roll) =>
  tokens
    .map((progress, index) => (canMoveToken(progress, roll) ? index : -1))
    .filter((index) => index !== -1);

const getNextTurnIndex = (players, currentIndex) => {
  if (!players.length) {
    return 0;
  }

  for (let step = 1; step <= players.length; step += 1) {
    const nextIndex = (currentIndex + step) % players.length;
    const finishedCount = players[nextIndex].tokens.filter((value) => value === FINISH_PROGRESS).length;
    if (finishedCount < TOKENS_PER_PLAYER) {
      return nextIndex;
    }
  }

  return currentIndex;
};

const moveTokenState = (players, playerIndex, tokenIndex, roll) => {
  const updatedPlayers = players.map((player) => ({
    ...player,
    tokens: [...player.tokens],
  }));

  const activePlayer = updatedPlayers[playerIndex];
  const current = activePlayer.tokens[tokenIndex];
  let nextProgress = current;

  if (current === -1 && roll === 6) {
    nextProgress = 0;
  } else if (current >= 0 && current < FINISH_PROGRESS && current + roll <= FINISH_PROGRESS) {
    nextProgress = current + roll;
  }

  activePlayer.tokens[tokenIndex] = nextProgress;

  let captured = false;
  const boardPosition = getBoardPosition(activePlayer, nextProgress);

  if (boardPosition && boardPosition.kind === 'outer' && !SAFE_CELLS.includes(boardPosition.index)) {
    updatedPlayers.forEach((player, index) => {
      if (index === playerIndex) {
        return;
      }

      player.tokens = player.tokens.map((opponentProgress) => {
        const opponentBoardPosition = getBoardPosition(player, opponentProgress);
        if (opponentBoardPosition && opponentBoardPosition.kind === 'outer' && opponentBoardPosition.index === boardPosition.index) {
          captured = true;
          return -1;
        }
        return opponentProgress;
      });
    });
  }

  return {
    nextPlayers: updatedPlayers,
    captured,
    finished: nextProgress === FINISH_PROGRESS,
  };
};

const pickComputerToken = (players, playerIndex, roll) => {
  const currentPlayer = players[playerIndex];
  const movable = getMovableTokens(currentPlayer.tokens, roll);
  if (!movable.length) {
    return null;
  }

  const finishingMove = movable.find((index) => {
    const current = currentPlayer.tokens[index];
    return (current === -1 && roll === 6 ? 0 : current + roll) === FINISH_PROGRESS;
  });

  if (finishingMove !== undefined) {
    return finishingMove;
  }

  const captureMove = movable.find((index) => {
    const progress = currentPlayer.tokens[index] === -1 ? 0 : currentPlayer.tokens[index] + roll;
    const boardPosition = getBoardPosition(currentPlayer, progress);
    if (!boardPosition || boardPosition.kind !== 'outer' || SAFE_CELLS.includes(boardPosition.index)) {
      return false;
    }

    return players.some((player, idx) => {
      if (idx === playerIndex) {
        return false;
      }
      return player.tokens.some((tokenProgress) => {
        const tokenPosition = getBoardPosition(player, tokenProgress);
        return tokenPosition && tokenPosition.kind === 'outer' && tokenPosition.index === boardPosition.index;
      });
    });
  });

  if (captureMove !== undefined) {
    return captureMove;
  }

  return movable.sort((a, b) => currentPlayer.tokens[b] - currentPlayer.tokens[a])[0];
};

export default function App() {
  const [gameMode, setGameMode] = useState('computer');
  const [playerCount, setPlayerCount] = useState(2);
  const [selectedColors, setSelectedColors] = useState(['green', 'yellow', 'blue', 'red']);
  const [players, setPlayers] = useState([]);
  const [currentTurnIndex, setCurrentTurnIndex] = useState(0);
  const [diceValue, setDiceValue] = useState(null);
  const [status, setStatus] = useState('Start a new game to play.');
  const [winner, setWinner] = useState(null);
  const [isRolling, setIsRolling] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [showMenu, setShowMenu] = useState(true);
  const [hasStarted, setHasStarted] = useState(false);
  const [profileName, setProfileName] = useState('Player');
  const [isHydrated, setIsHydrated] = useState(false);
  const diceSpin = useRef(new Animated.Value(0)).current;
  const activeSoundsRef = useRef([]);

  const windowWidth = Dimensions.get('window').width;
  const boardSize = Math.min(windowWidth - 32, 420);
  const cellSize = Math.floor(boardSize / GRID_SIZE);
  const actualBoardSize = cellSize * GRID_SIZE;
  const currentPlayer = players[currentTurnIndex];
  const displayedDiceValue = isRolling ? ((diceValue ?? 1) % 6) + 1 : diceValue;
  const normalizedProfileName = profileName.trim() || 'Player';

  const movableTokens = useMemo(() => {
    if (!currentPlayer || diceValue === null || currentPlayer.isComputer) {
      return [];
    }

    return getMovableTokens(currentPlayer.tokens, diceValue);
  }, [currentPlayer, diceValue]);

  useEffect(() => {
    let isMounted = true;

    const hydrateLocalData = async () => {
      const [savedProfile, savedPreferences, savedSnapshot] = await Promise.all([
        localDb.getItem(LOCAL_DB_KEYS.profile, null),
        localDb.getItem(LOCAL_DB_KEYS.preferences, null),
        localDb.getItem(LOCAL_DB_KEYS.gameSnapshot, null),
      ]);

      if (!isMounted) {
        return;
      }

      if (savedProfile?.name) {
        setProfileName(savedProfile.name);
      }

      if (savedPreferences) {
        setGameMode(savedPreferences.gameMode || 'computer');
        setPlayerCount(savedPreferences.playerCount || 2);
        setSelectedColors(savedPreferences.selectedColors || ['green', 'yellow', 'blue', 'red']);
      }

      if (savedSnapshot?.hasStarted && Array.isArray(savedSnapshot.players)) {
        setPlayers(savedSnapshot.players);
        setCurrentTurnIndex(savedSnapshot.currentTurnIndex || 0);
        setDiceValue(savedSnapshot.diceValue ?? null);
        setStatus(savedSnapshot.status || 'Game restored locally.');
        setWinner(savedSnapshot.winner || null);
        setIsPaused(false);
        setShowMenu(false);
        setHasStarted(true);
      }

      setIsHydrated(true);
    };

    hydrateLocalData();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (!isHydrated) {
      return;
    }

    localDb.setItem(LOCAL_DB_KEYS.profile, {
      name: normalizedProfileName,
      updatedAt: new Date().toISOString(),
    });
  }, [isHydrated, normalizedProfileName]);

  useEffect(() => {
    if (!isHydrated) {
      return;
    }

    localDb.setItem(LOCAL_DB_KEYS.preferences, {
      gameMode,
      playerCount,
      selectedColors,
      updatedAt: new Date().toISOString(),
    });
  }, [gameMode, isHydrated, playerCount, selectedColors]);

  useEffect(() => {
    if (!isHydrated) {
      return;
    }

    if (!hasStarted) {
      localDb.removeItem(LOCAL_DB_KEYS.gameSnapshot);
      return;
    }

    localDb.setItem(LOCAL_DB_KEYS.gameSnapshot, {
      players,
      currentTurnIndex,
      diceValue,
      status,
      winner,
      hasStarted,
      updatedAt: new Date().toISOString(),
    });
  }, [currentTurnIndex, diceValue, hasStarted, isHydrated, players, status, winner]);

  useEffect(() => {
    const winningPlayer = players.find(
      (player) => player.tokens.filter((value) => value === FINISH_PROGRESS).length === TOKENS_PER_PLAYER,
    );

    if (winningPlayer) {
      setWinner(`${winningPlayer.displayLabel} wins!`);
      setStatus(`${winningPlayer.displayLabel} brought all tokens home.`);
    }
  }, [players]);

  useEffect(() => {
    if (!currentPlayer || winner || isPaused || !currentPlayer.isComputer || isRolling || diceValue !== null) {
      return undefined;
    }

    const timer = setTimeout(() => {
      rollDice();
    }, 800);

    return () => clearTimeout(timer);
  }, [currentPlayer, winner, isPaused, isRolling, diceValue]);

  useEffect(() => {
    if (!isRolling) {
      diceSpin.stopAnimation();
      diceSpin.setValue(0);
      return undefined;
    }

    const loop = Animated.loop(
      Animated.timing(diceSpin, {
        toValue: 1,
        duration: 450,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );

    loop.start();

    return () => {
      loop.stop();
      diceSpin.stopAnimation();
      diceSpin.setValue(0);
    };
  }, [diceSpin, isRolling]);

  useEffect(() => () => {
    activeSoundsRef.current.forEach((sound) => {
      sound.unloadAsync();
    });
    activeSoundsRef.current = [];
  }, []);

  const playSound = async (soundKey) => {
    const uri = SOUND_URLS[soundKey];
    if (!uri) {
      return;
    }

    try {
      const { sound } = await Audio.Sound.createAsync({ uri }, { shouldPlay: true, volume: 0.65 });
      activeSoundsRef.current.push(sound);
      sound.setOnPlaybackStatusUpdate((status) => {
        if (status.didJustFinish || status.isLoaded === false) {
          sound.unloadAsync();
          activeSoundsRef.current = activeSoundsRef.current.filter((item) => item !== sound);
        }
      });
    } catch (error) {
      setStatus((previous) => previous);
    }
  };

  const resetGame = (nextMode = gameMode, nextPlayerCount = playerCount, nextColors = selectedColors) => {
    const freshPlayers = buildPlayers(nextMode, nextPlayerCount, nextColors).map((player, index) => ({
      ...player,
      displayLabel: nextMode === 'computer' && index === 0 ? normalizedProfileName : player.displayLabel,
    }));
    setPlayers(freshPlayers);
    setCurrentTurnIndex(0);
    setDiceValue(null);
    setWinner(null);
    setIsRolling(false);
    setIsPaused(false);
    setShowMenu(false);
    setHasStarted(true);
    setStatus(
      nextMode === 'local'
        ? `Local multiplayer ready for ${nextPlayerCount} players.`
        : `Vs computer ready with ${nextPlayerCount} total players.`,
    );
    playSound('start');
  };

  const switchTurn = (fromIndex) => {
    const nextTurnIndex = getNextTurnIndex(players, fromIndex);
    const nextPlayer = players[nextTurnIndex];
    setCurrentTurnIndex(nextTurnIndex);
    setDiceValue(null);
    setStatus(nextPlayer.isComputer ? `${nextPlayer.displayLabel} is thinking...` : `${nextPlayer.displayLabel}, roll the dice.`);
  };

  const rollDice = () => {
    if (!currentPlayer || winner || isPaused || isRolling || diceValue !== null) {
      return;
    }

    setIsRolling(true);
    playSound('roll');
    const value = Math.floor(Math.random() * 6) + 1;

    setTimeout(() => {
      const activePlayer = players[currentTurnIndex];
      const movable = getMovableTokens(activePlayer.tokens, value);
      setDiceValue(value);
      setIsRolling(false);

      if (!movable.length) {
        setStatus(`${activePlayer.displayLabel} rolled ${value} and has no valid move.`);
        setTimeout(() => {
          switchTurn(currentTurnIndex);
        }, 500);
        return;
      }

      if (activePlayer.isComputer) {
        setStatus(`${activePlayer.displayLabel} rolled ${value}.`);
        setTimeout(() => {
          const selectedToken = pickComputerToken(players, currentTurnIndex, value);
          if (selectedToken !== null) {
            handleMove(currentTurnIndex, selectedToken, value);
          }
        }, 650);
      } else {
        setStatus(`${activePlayer.displayLabel} rolled ${value}. Tap a highlighted token.`);
      }
    }, 450);
  };

  const handleMove = (playerIndex, tokenIndex, rolledValue = diceValue) => {
    const activePlayer = players[playerIndex];
    if (!activePlayer || winner || isPaused || rolledValue === null || playerIndex !== currentTurnIndex) {
      return;
    }

    const legalMoves = getMovableTokens(activePlayer.tokens, rolledValue);
    if (!legalMoves.includes(tokenIndex)) {
      return;
    }

    const { nextPlayers, captured, finished } = moveTokenState(players, playerIndex, tokenIndex, rolledValue);
    const earnedExtraTurn = rolledValue === 6;

    setPlayers(nextPlayers);

    if (captured) {
      setStatus(`${activePlayer.displayLabel} rolled ${rolledValue} and captured a token.`);
      playSound('capture');
    } else if (finished) {
      setStatus(`${activePlayer.displayLabel} rolled ${rolledValue} and finished a token.`);
      playSound('move');
    } else {
      setStatus(`${activePlayer.displayLabel} moved token ${tokenIndex + 1} by ${rolledValue}.`);
      playSound('move');
    }

    if (earnedExtraTurn) {
      setDiceValue(null);
      setCurrentTurnIndex(playerIndex);
      setTimeout(() => {
        setStatus(activePlayer.isComputer ? `${activePlayer.displayLabel} earned an extra turn.` : `${activePlayer.displayLabel} earned an extra turn. Roll again.`);
      }, 250);
      return;
    }

    setTimeout(() => {
      const nextTurnIndex = getNextTurnIndex(nextPlayers, playerIndex);
      const nextPlayer = nextPlayers[nextTurnIndex];
      setCurrentTurnIndex(nextTurnIndex);
      setDiceValue(null);
      setStatus(nextPlayer.isComputer ? `${nextPlayer.displayLabel} is thinking...` : `${nextPlayer.displayLabel}, roll the dice.`);
    }, 500);
  };

  const handleModeChange = (modeKey) => {
    setGameMode(modeKey);
  };

  const handlePlayerCountChange = (count) => {
    setPlayerCount(count);
  };

  const handleColorChange = (playerIndex, colorKey) => {
    setSelectedColors((previous) => {
      const next = [...previous];
      const existingIndex = next.indexOf(colorKey);

      if (existingIndex !== -1) {
        [next[playerIndex], next[existingIndex]] = [next[existingIndex], next[playerIndex]];
      } else {
        next[playerIndex] = colorKey;
      }

      return next;
    });
  };

  const startConfiguredGame = () => {
    resetGame(gameMode, playerCount, selectedColors);
  };

  const togglePause = () => {
    if (winner) {
      return;
    }

    setIsPaused((previous) => {
      const next = !previous;
      setStatus(next ? 'Game paused.' : `${players[currentTurnIndex]?.displayLabel || 'Player'} turn.`);
      return next;
    });
  };

  const cellMap = Array.from({ length: GRID_SIZE * GRID_SIZE }, () => ({ tokens: [] }));
  const homeMap = Array.from({ length: GRID_SIZE * GRID_SIZE }, () => ({ tokens: [] }));

  players.forEach((player, playerIndex) => {
    player.tokens.forEach((progress, tokenIndex) => {
      if (progress === -1 && player.yardIndex < HOME_YARDS.length) {
        const homePosition = HOME_YARDS[player.yardIndex][tokenIndex];
        const homeFlatIndex = homePosition.y * GRID_SIZE + homePosition.x;
        homeMap[homeFlatIndex].tokens.push({ playerIndex, tokenIndex });
        return;
      }

      const boardIndex = getBoardPosition(player, progress);
      if (boardIndex === null) {
        return;
      }

      const position =
        boardIndex.kind === 'outer'
          ? OUTER_PATH[boardIndex.index]
          : HOME_LANES[player.laneIndex][boardIndex.index];
      const flatIndex = position.y * GRID_SIZE + position.x;
      cellMap[flatIndex].tokens.push({ playerIndex, tokenIndex });
    });
  });

  const renderToken = (playerIndex, tokenIndex, compact = false, extraStyle = null) => {
    const player = players[playerIndex];
    const isMovable = playerIndex === currentTurnIndex && !player.isComputer && movableTokens.includes(tokenIndex);

    return (
      <Pressable
        key={`${player.key}-${tokenIndex}`}
        onPress={() => handleMove(playerIndex, tokenIndex)}
        disabled={player.isComputer || playerIndex !== currentTurnIndex || !movableTokens.includes(tokenIndex)}
        style={[
          styles.token,
          compact ? styles.tokenCompact : null,
          { backgroundColor: player.color },
          isMovable ? styles.tokenActive : null,
          extraStyle,
        ]}
      >
        <Text style={styles.tokenText}>{tokenIndex + 1}</Text>
      </Pressable>
    );
  };

  const renderDiceFace = (value) => {
    const pipMap = {
      1: [5],
      2: [1, 9],
      3: [1, 5, 9],
      4: [1, 3, 7, 9],
      5: [1, 3, 5, 7, 9],
      6: [1, 3, 4, 6, 7, 9],
    };

    return (
      <View style={styles.diceFaceGrid}>
        {Array.from({ length: 9 }).map((_, index) => {
          const pipIndex = index + 1;
          return (
            <View key={`pip-${pipIndex}`} style={styles.diceCell}>
              {pipMap[value || 1]?.includes(pipIndex) ? <View style={styles.dicePip} /> : null}
            </View>
          );
        })}
      </View>
    );
  };

  const boardScale = actualBoardSize / BOARD_VIEWBOX_SIZE;
  const boardTokenSize = Math.max(18, Math.floor(cellSize * 0.68));
  const boardTokenOverlays = [];

  Array.from({ length: GRID_SIZE * GRID_SIZE }).forEach((_, index) => {
    const x = index % GRID_SIZE;
    const y = Math.floor(index / GRID_SIZE);
    const center = getBoardCellCenter(x, y);
    const tokens = [...homeMap[index].tokens, ...cellMap[index].tokens];

    tokens.forEach(({ playerIndex, tokenIndex }, stackIndex) => {
      const offset = getTokenOffset(stackIndex, boardTokenSize);
      boardTokenOverlays.push(
        renderToken(playerIndex, tokenIndex, false, {
          position: 'absolute',
          width: boardTokenSize,
          height: boardTokenSize,
          borderRadius: boardTokenSize / 2,
          left: center.x * boardScale - boardTokenSize / 2 + offset.x,
          top: center.y * boardScale - boardTokenSize / 2 + offset.y,
          zIndex: 2,
        }),
      );
    });
  });

  const trackRects = OUTER_PATH.map((cell, index) => {
    const origin = getBoardCellOrigin(cell.x, cell.y);
    return (
      <Rect
        key={`track-${index}`}
        x={origin.x}
        y={origin.y}
        width={BOARD_CELL_UNIT}
        height={BOARD_CELL_UNIT}
        fill="#ffffff"
        stroke="#1f2937"
        strokeWidth="1"
      />
    );
  });

  const laneRects = COLOR_PRESETS.flatMap((preset) =>
    HOME_LANES[preset.laneIndex].map((cell, cellIndex) => {
      const origin = getBoardCellOrigin(cell.x, cell.y);
      return (
        <Rect
          key={`lane-${preset.key}-${cellIndex}`}
          x={origin.x}
          y={origin.y}
          width={BOARD_CELL_UNIT}
          height={BOARD_CELL_UNIT}
          fill={preset.color}
          stroke="#1f2937"
          strokeWidth="1"
        />
      );
    }),
  );

  const baseRects = [
    { x: 0, y: 0, color: '#16a34a' },
    { x: 9, y: 0, color: '#facc15' },
    { x: 9, y: 9, color: '#2563eb' },
    { x: 0, y: 9, color: '#ef4444' },
  ].map((base, index) => {
    const origin = getBoardCellOrigin(base.x, base.y);
    return (
      <Rect
        key={`base-${index}`}
        x={origin.x}
        y={origin.y}
        width={BOARD_CELL_UNIT * 6}
        height={BOARD_CELL_UNIT * 6}
        fill={base.color}
      />
    );
  });

  const baseInnerRects = [
    { x: 1, y: 1 },
    { x: 10, y: 1 },
    { x: 10, y: 10 },
    { x: 1, y: 10 },
  ].map((base, index) => {
    const origin = getBoardCellOrigin(base.x, base.y);
    return (
      <Rect
        key={`base-inner-${index}`}
        x={origin.x}
        y={origin.y}
        width={BOARD_CELL_UNIT * 4}
        height={BOARD_CELL_UNIT * 4}
        rx={BOARD_CELL_UNIT * 0.3}
        fill="#ffffff"
      />
    );
  });

  const homePocketRects = HOME_YARDS.flatMap((yard, yardIndex) =>
    yard.map((cell, cellIndex) => {
      const origin = getBoardCellOrigin(cell.x - 1, cell.y - 1);
      return (
        <Rect
          key={`pocket-${yardIndex}-${cellIndex}`}
          x={origin.x + BOARD_CELL_UNIT * 0.1}
          y={origin.y + BOARD_CELL_UNIT * 0.1}
          width={BOARD_CELL_UNIT * 1.8}
          height={BOARD_CELL_UNIT * 1.8}
          rx={BOARD_CELL_UNIT * 0.22}
          fill="#ffffff"
          stroke="#475569"
          strokeWidth="1.5"
        />
      );
    }),
  );

  const gridLines = Array.from({ length: GRID_SIZE + 1 }).flatMap((_, index) => {
    const coordinate = index * BOARD_CELL_UNIT;
    return [
      <Line key={`v-${index}`} x1={coordinate} y1={0} x2={coordinate} y2={BOARD_VIEWBOX_SIZE} stroke="#1f2937" strokeWidth="1" />,
      <Line key={`h-${index}`} x1={0} y1={coordinate} x2={BOARD_VIEWBOX_SIZE} y2={coordinate} stroke="#1f2937" strokeWidth="1" />,
    ];
  });

  const safeStars = STAR_CELLS.map((cell, index) => {
    const center = getBoardCellCenter(cell.x, cell.y);
    return (
      <SvgText
        key={`star-${index}`}
        x={center.x}
        y={center.y + BOARD_CELL_UNIT * 0.18}
        fontSize={BOARD_CELL_UNIT * 0.72}
        fontWeight="700"
        fill="#334155"
        textAnchor="middle"
      >
        ★
      </SvgText>
    );
  });

  const startCellRects = COLOR_PRESETS.map((preset) => {
    const cell = OUTER_PATH[preset.startIndex];
    const origin = getBoardCellOrigin(cell.x, cell.y);
    return (
      <Rect
        key={`start-cell-${preset.key}`}
        x={origin.x}
        y={origin.y}
        width={BOARD_CELL_UNIT}
        height={BOARD_CELL_UNIT}
        fill={preset.color}
        stroke="#1f2937"
        strokeWidth="1"
      />
    );
  });

  const startArrows = ARROW_CELLS.map((cell, index) => {
    const center = getBoardCellCenter(cell.x, cell.y);
    return (
      <SvgText
        key={`arrow-${index}`}
        x={center.x}
        y={center.y + BOARD_CELL_UNIT * 0.16}
        fontSize={BOARD_CELL_UNIT * 0.62}
        fontWeight="700"
        fill={cell.color}
        textAnchor="middle"
      >
        {cell.label}
      </SvgText>
    );
  });

  const centerTriangles = [
    { points: '120,120 180,120 150,150', color: '#facc15' },
    { points: '180,120 180,180 150,150', color: '#2563eb' },
    { points: '120,180 180,180 150,150', color: '#ef4444' },
    { points: '120,120 120,180 150,150', color: '#16a34a' },
  ].map((triangle, index) => (
    <Polygon key={`triangle-${index}`} points={triangle.points} fill={triangle.color} stroke="#1f2937" strokeWidth="1" />
  ));

  const boardSvg = (
    <Svg width="100%" height="100%" viewBox={`0 0 ${BOARD_VIEWBOX_SIZE} ${BOARD_VIEWBOX_SIZE}`}>
      <Rect x={0} y={0} width={BOARD_VIEWBOX_SIZE} height={BOARD_VIEWBOX_SIZE} fill="#ffffff" />
      {baseRects}
      <Rect x={120} y={0} width={60} height={120} fill="#ffffff" />
      <Rect x={0} y={120} width={120} height={60} fill="#ffffff" />
      <Rect x={180} y={120} width={120} height={60} fill="#ffffff" />
      <Rect x={120} y={180} width={60} height={120} fill="#ffffff" />
      {baseInnerRects}
      {trackRects}
      {laneRects}
      {centerTriangles}
      {startCellRects}
      {gridLines}
      {homePocketRects}
      {safeStars}
      {startArrows}
      <Rect x={0.5} y={0.5} width={BOARD_VIEWBOX_SIZE - 1} height={BOARD_VIEWBOX_SIZE - 1} fill="transparent" stroke="#111827" strokeWidth="3" rx="4" />
    </Svg>
  );

  const diceRotation = diceSpin.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>{APP_CONFIG.name}</Text>
        <Text style={styles.subtitle}>{APP_CONFIG.tagline}</Text>

        {!hasStarted ? (
          <View style={styles.setupCard}>
            <Text style={styles.sectionTitle}>Local Profile</Text>
            <TextInput
              value={profileName}
              onChangeText={setProfileName}
              placeholder="Enter your player name"
              maxLength={24}
              style={styles.profileInput}
            />

            <Text style={styles.sectionTitle}>Game Mode</Text>
            <View style={styles.optionRow}>
              {MODE_OPTIONS.map((option) => (
                <Pressable
                  key={option.key}
                  style={[styles.optionButton, gameMode === option.key ? styles.optionButtonActive : null]}
                  onPress={() => handleModeChange(option.key)}
                >
                  <Text style={[styles.optionButtonText, gameMode === option.key ? styles.optionButtonTextActive : null]}>
                    {option.label}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Text style={styles.sectionTitle}>Players</Text>
            <View style={styles.optionRow}>
              {PLAYER_COUNT_OPTIONS.map((count) => (
                <Pressable
                  key={`setup-count-${count}`}
                  style={[styles.countButton, playerCount === count ? styles.optionButtonActive : null]}
                  onPress={() => handlePlayerCountChange(count)}
                >
                  <Text style={[styles.optionButtonText, playerCount === count ? styles.optionButtonTextActive : null]}>{count}</Text>
                </Pressable>
              ))}
            </View>

            <Text style={styles.sectionTitle}>Piece Colors</Text>
            {Array.from({ length: playerCount }).map((_, index) => (
              <View key={`color-row-${index}`} style={styles.colorPickerRow}>
                <Text style={styles.colorPickerLabel}>{gameMode === 'computer' ? (index === 0 ? normalizedProfileName : `Computer ${index}`) : `Player ${index + 1}`}</Text>
                <View style={styles.colorOptionsRow}>
                  {COLOR_PRESETS.map((preset) => {
                    const active = selectedColors[index] === preset.key;
                    return (
                      <Pressable
                        key={`color-${index}-${preset.key}`}
                        style={[styles.colorChip, { backgroundColor: preset.color }, active ? styles.colorChipActive : null]}
                        onPress={() => handleColorChange(index, preset.key)}
                      >
                        <Text style={styles.colorChipText}>{preset.label}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            ))}

            <Pressable style={styles.startGameButton} onPress={startConfiguredGame}>
              <Text style={styles.startGameButtonText}>Start Game</Text>
            </Pressable>
          </View>
        ) : null}

        {hasStarted ? (
          <View style={styles.topBar}>
            <Pressable style={styles.topButton} onPress={() => setShowMenu((previous) => !previous)}>
              <Text style={styles.topButtonText}>New Game</Text>
            </Pressable>
            <Pressable style={styles.topButton} onPress={togglePause}>
              <Text style={styles.topButtonText}>{isPaused ? 'Resume' : 'Pause'}</Text>
            </Pressable>
          </View>
        ) : null}

        {hasStarted ? (
          <View style={styles.playersGrid}>
            {players.map((player, index) => {
              return (
                <View
                  key={player.key}
                  style={[
                    styles.playerCard,
                    currentTurnIndex === index ? styles.activeCard : null,
                    { borderColor: currentTurnIndex === index ? player.color : '#e2e8f0' },
                  ]}
                >
                  <Text style={styles.playerTitle}>{player.displayLabel}</Text>
                  <View style={styles.tokenRow}>{player.tokens.map((_, tokenIndex) => renderToken(index, tokenIndex, true))}</View>
                </View>
              );
            })}
          </View>
        ) : null}

        {hasStarted ? (
          <View style={styles.board}>
            <View
              style={[
                styles.boardGrid,
                {
                  width: actualBoardSize,
                  height: actualBoardSize,
                },
              ]}
            >
              <View style={styles.boardSvgLayer}>{boardSvg}</View>
              <View pointerEvents="box-none" style={styles.boardTokenLayer}>
                {boardTokenOverlays}
              </View>
            </View>
          </View>
        ) : null}

        {hasStarted ? (
          <View style={styles.bottomPanel}>
            <Text style={styles.turnBanner}>{winner || `Turn: ${currentPlayer?.displayLabel || '-'}`}</Text>
            <Animated.View style={[styles.diceFace, { transform: [{ rotate: diceRotation }] }]}> 
              {renderDiceFace(displayedDiceValue || 1)}
            </Animated.View>
            <Pressable
              style={[
                styles.rollButton,
                !currentPlayer || currentPlayer.isComputer || diceValue !== null || winner || isRolling || isPaused ? styles.buttonDisabled : null,
              ]}
              onPress={rollDice}
              disabled={!currentPlayer || currentPlayer.isComputer || diceValue !== null || !!winner || isRolling || isPaused}
            >
              <Text style={styles.rollButtonText}>{isRolling ? 'Rolling...' : 'Roll Dice'}</Text>
            </Pressable>
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  container: {
    padding: 16,
    alignItems: 'center',
    paddingBottom: 28,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: '#0f172a',
  },
  subtitle: {
    marginTop: 4,
    marginBottom: 12,
    fontSize: 14,
    color: '#475569',
  },
  setupCard: {
    width: '100%',
    backgroundColor: '#ffffff',
    borderRadius: 18,
    padding: 16,
    marginTop: 12,
    marginBottom: 16,
  },
  topBar: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 12,
  },
  topButton: {
    flex: 1,
    backgroundColor: '#0f172a',
    paddingVertical: 12,
    borderRadius: 14,
    alignItems: 'center',
  },
  topButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
  configCard: {
    width: '100%',
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 14,
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 8,
  },
  profileInput: {
    width: '100%',
    backgroundColor: '#f8fafc',
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: '#0f172a',
    fontSize: 15,
    marginBottom: 14,
  },
  optionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  optionButton: {
    backgroundColor: '#e2e8f0',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
  },
  optionButtonActive: {
    backgroundColor: '#2563eb',
  },
  optionButtonText: {
    color: '#475569',
    fontSize: 14,
  },
  optionButtonTextActive: {
    color: '#ffffff',
  },
  countButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  colorPickerRow: {
    marginBottom: 14,
  },
  colorPickerLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0f172a',
    marginBottom: 8,
  },
  colorOptionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  colorChip: {
    minWidth: 74,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 2,
    borderColor: 'transparent',
    alignItems: 'center',
  },
  colorChipActive: {
    borderColor: '#0f172a',
  },
  colorChipText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
  startGameButton: {
    marginTop: 8,
    backgroundColor: '#2563eb',
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
  },
  startGameButtonText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
  },
  diceFace: {
    width: 82,
    height: 82,
    borderRadius: 18,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    borderWidth: 3,
    borderColor: '#0f172a',
  },
  diceFaceGrid: {
    width: '72%',
    height: '72%',
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  diceCell: {
    width: '33.33%',
    height: '33.33%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dicePip: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#0f172a',
  },
  rollButton: {
    backgroundColor: '#22c55e',
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 12,
  },
  buttonDisabled: {
    backgroundColor: '#94a3b8',
  },
  rollButtonText: {
    color: '#ffffff',
    fontWeight: '700',
  },
  playersGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 12,
    marginBottom: 14,
  },
  playerCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 2,
    borderColor: '#e2e8f0',
    width: 132,
  },
  activeCard: {
    borderColor: '#f59e0b',
  },
  playerTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0f172a',
    textAlign: 'center',
  },
  tokenRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 8,
    justifyContent: 'center',
  },
  board: {
    width: '100%',
    alignItems: 'center',
    marginBottom: 14,
  },
  boardGrid: {
    backgroundColor: '#111827',
    borderRadius: 8,
    position: 'relative',
    overflow: 'hidden',
  },
  boardSvgLayer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  boardTokenLayer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  token: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#ffffff',
  },
  tokenCompact: {
    width: 16,
    height: 16,
    borderRadius: 8,
  },
  tokenActive: {
    transform: [{ scale: 1.08 }],
    borderColor: '#facc15',
  },
  tokenText: {
    color: '#ffffff',
    fontSize: 8,
    fontWeight: '800',
  },
  bottomPanel: {
    width: '100%',
    marginTop: 14,
    marginBottom: 10,
    backgroundColor: '#0f172a',
    borderRadius: 16,
    padding: 14,
    alignItems: 'center',
  },
  turnBanner: {
    fontSize: 16,
    fontWeight: '700',
    color: '#ffffff',
    marginBottom: 12,
  },
});
