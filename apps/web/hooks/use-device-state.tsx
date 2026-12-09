"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
} from "react";
import { toast } from "sonner";
import {
  LAMP_KEYS,
  type ActivityEvent,
  type AppSettings,
  type AssistantSession,
  type ChatMessage,
  type CommandSource,
  type DataSourceMode,
  type DeviceExtended,
  type LampCommand,
  type LampKey,
  type LampStateMap,
  type SensorReading,
  type SensorStatus,
} from "@/types/sabda";
import {
  createInitialLampCommands,
  INITIAL_LAMP_STATES,
  LAMP_LABELS,
} from "@/data/lamps-config";
import {
  generateNextSimulatedReading,
  generateSensorHistory,
} from "@/data/demo-sensors";
import { createInitialActivities } from "@/data/demo-activities";
import { getMockDevices } from "@/data/demo-devices";
import {
  createInitialChatMessages,
  getMockAssistantSession,
} from "@/data/demo-assistant";
import {
  fetchLiveActivities,
  fetchLiveCommands,
  fetchLiveDevices,
  fetchLiveTelemetryHistory,
  fetchLiveTelemetryLatest,
  postLiveRelayCommand,
  sendLampCommand,
} from "@/lib/api/sabda-api";
import { toWibIsoString } from "@/lib/time";
import { usePolling } from "@/hooks/use-polling";
import { useAuth } from "@/hooks/use-auth";

interface DeviceState {
  isSimulated: boolean;
  backendConnected: boolean;
  lamps: LampStateMap;
  pendingLamps: Record<LampKey, boolean>;
  commands: LampCommand[];
  sensorReadings: SensorReading[];
  sensorStatus: SensorStatus;
  activities: ActivityEvent[];
  devices: DeviceExtended[];
  chatMessages: ChatMessage[];
  hasLiveVoiceChats: boolean;
  assistantSession: AssistantSession;
  settings: AppSettings;
  lastUpdatedMs: number;
  lastUpdatedIso: string;
}

type Action =
  | {
    type: "SYNC_FROM_BACKEND";
    latest: SensorReading | null;
    history: SensorReading[];
    commands: LampCommand[];
    activities: ActivityEvent[];
    devices: DeviceExtended[];
    syncedMs: number;
    s3PingStatus?: "online" | "offline" | "standby";
    s3PingLatencyMs?: number | null;
  }
  | { type: "BACKEND_OFFLINE" }
  | { type: "ENTER_DEMO_MODE" }
  | { type: "LIVE_UNREACHABLE" }
  | { type: "COMMAND_PENDING"; command: LampCommand }
  | { type: "COMMANDS_QUEUED"; commands: LampCommand[] }
  | { type: "COMMAND_ACKED"; commandId: number; ackedAt: string }
  | { type: "COMMAND_FAILED"; commandId: number }
  | { type: "APPEND_SENSOR_READING"; reading: SensorReading; updatedMs: number }
  | { type: "SET_SENSOR_STATUS"; status: SensorStatus }
  | { type: "ADD_ACTIVITY"; activity: ActivityEvent }
  | { type: "ADD_CHAT_MESSAGES"; messages: ChatMessage[] }
  | { type: "UPDATE_SETTINGS"; payload: Partial<AppSettings> };

const DEFAULT_SETTINGS: AppSettings = {
  dataSourceMode: "live",
  simulateCommandFailure: false,
  pollingIntervalMs: 5000,
  temperatureUnit: "C",
  notifyLampChanges: true,
  notifySensorAlert: true,
  notifyDeviceConnection: true,
  compactDensity: false,
  profileName: "Admin SABDA",
  profileRole: "Admin Sistem",
  profileEmail: "admin@sabda.id",
  s3IpAddress: "192.168.137.170",
};

function createInitialState(): DeviceState {
  // Deterministic initial state for SSR (prevents server/client hydration mismatch).
  // Real PostgreSQL data replaces this immediately on client mount via syncFromGateway().
  const initialIso = "2026-12-01T16:00:00+07:00";
  const initialMs = new Date(initialIso).getTime();
  const initialLamps = { ...INITIAL_LAMP_STATES.data };
  return {
    isSimulated: true,
    backendConnected: false,
    lamps: initialLamps,
    pendingLamps: {
      ruang_tamu: false,
      kamar: false,
      dapur: false,
    },
    commands: [],
    sensorReadings: [],
    sensorStatus: "ok",
    activities: [],
    devices: getMockDevices().data.map((d) => ({ ...d, lastSeen: null })),
    chatMessages: createInitialChatMessages().data.map((m, idx) => ({
      ...m,
      timestamp: `2026-12-01T15:${String(40 + idx * 3).padStart(2, "0")}:00+07:00`,
    })),
    hasLiveVoiceChats: false,
    assistantSession: {
      ...getMockAssistantSession().data,
      startedAt: "2026-12-01T15:30:00+07:00",
    },
    settings: DEFAULT_SETTINGS,
    lastUpdatedMs: initialMs,
    lastUpdatedIso: initialIso,
  };
}

function deviceReducer(state: DeviceState, action: Action): DeviceState {
  switch (action.type) {
    case "SYNC_FROM_BACKEND": {
      const hasTelemetry = action.latest !== null;
      const nextLamps = action.latest?.lampu
        ? { ...action.latest.lampu }
        : state.lamps;
      const nextPending: Record<LampKey, boolean> = {
        ruang_tamu: action.commands.some(
          (c) => c.lampu === "ruang_tamu" && c.state === "pending"
        ),
        kamar: action.commands.some(
          (c) => c.lampu === "kamar" && c.state === "pending"
        ),
        dapur: action.commands.some(
          (c) => c.lampu === "dapur" && c.state === "pending"
        ),
      };

      const readings =
        action.history.length > 0
          ? action.history
          : action.latest
            ? [action.latest]
            : state.sensorReadings;

      const mergedDevices = (
        action.devices.length > 0 ? action.devices : state.devices
      ).map((dev) => {
        if (!dev.reportsTelemetry && action.s3PingStatus) {
          return {
            ...dev,
            connectionStatus: action.s3PingStatus,
            connectivity:
              action.s3PingStatus === "online"
                ? `Wi-Fi Lokal aktif (Ping ${action.s3PingLatencyMs ?? 1} ms) dan Cloud Xiaozhi`
                : action.s3PingStatus === "offline"
                  ? "IP lokal tidak merespons ping"
                  : dev.connectivity,
          };
        }
        return dev;
      });

      // Auto-generate percakapan chat jika backend menangkap perintah suara (source === "voice").
      // Kelompokkan perintah suara yang berdekatan (<= 4 detik) agar perintah "semua lampu"
      // atau gabungan beberapa lampu tampil sebagai 1 percakapan alami.
      const voiceCommands = action.commands
        .filter((c) => c.source === "voice")
        .slice(0, 30)
        .reverse();

      const voiceGroups: typeof voiceCommands[] = [];
      for (const cmd of voiceCommands) {
        const lastGroup = voiceGroups[voiceGroups.length - 1];
        const cmdMs = Date.parse(cmd.created_at);
        const prevMs = lastGroup ? Date.parse(lastGroup[lastGroup.length - 1].created_at) : 0;
        if (lastGroup && Number.isFinite(cmdMs) && Number.isFinite(prevMs) && Math.abs(cmdMs - prevMs) <= 4000) {
          lastGroup.push(cmd);
        } else {
          voiceGroups.push([cmd]);
        }
      }

      const formatRoomList = (names: string[]) => {
        if (names.length === 1) return names[0];
        if (names.length === 2) return `${names[0]} dan ${names[1]}`;
        return `${names.slice(0, -1).join(", ")}, dan ${names[names.length - 1]}`;
      };

      const generatedLampTurns = voiceGroups.slice(-20).map((group) => {
        const byLamp = new Map<LampKey, (typeof group)[number]>();
        for (const c of group) byLamp.set(c.lampu, c);
        const uniqueCmds = Array.from(byLamp.values());

        const onNames = uniqueCmds
          .filter((c) => c.nyala)
          .map((c) => (LAMP_LABELS[c.lampu] ?? c.lampu).toLowerCase());
        const offNames = uniqueCmds
          .filter((c) => !c.nyala)
          .map((c) => (LAMP_LABELS[c.lampu] ?? c.lampu).toLowerCase());
        const allBadgeNames = uniqueCmds.map((c) => LAMP_LABELS[c.lampu] ?? c.lampu);

        let userText = "";
        let botText = "";
        let badgeTarget = allBadgeNames.join(", ");

        if (uniqueCmds.length === 3 && onNames.length === 3) {
          userText = "Sabda, nyalakan semua lampu.";
          botText = "Baik, semua lampu (Kamar, Ruang Tamu, dan Dapur) sudah berhasil dinyalakan melalui ESP32 V1.";
          badgeTarget = "Semua";
        } else if (uniqueCmds.length === 3 && offNames.length === 3) {
          userText = "Sabda, matikan semua lampu.";
          botText = "Baik, semua lampu (Kamar, Ruang Tamu, dan Dapur) sudah berhasil dimatikan melalui ESP32 V1.";
          badgeTarget = "Semua";
        } else if (onNames.length > 0 && offNames.length > 0) {
          userText = `Sabda, nyalakan lampu ${formatRoomList(onNames)} dan matikan lampu ${formatRoomList(offNames)}.`;
          botText = `Baik, lampu ${formatRoomList(onNames)} sudah dinyalakan dan lampu ${formatRoomList(offNames)} sudah dimatikan melalui ESP32 V1.`;
          badgeTarget = `${uniqueCmds.length} Perintah`;
        } else if (onNames.length > 0) {
          userText = `Sabda, nyalakan lampu ${formatRoomList(onNames)}.`;
          botText = `Baik, lampu ${formatRoomList(onNames)} sudah berhasil dinyalakan melalui ESP32 V1.`;
        } else {
          userText = `Sabda, matikan lampu ${formatRoomList(offNames)}.`;
          botText = `Baik, lampu ${formatRoomList(offNames)} sudah berhasil dimatikan melalui ESP32 V1.`;
        }

        const firstCmd = uniqueCmds[0];
        const lastCmd = uniqueCmds[uniqueCmds.length - 1];
        return {
          sortMs: Date.parse(firstCmd.created_at) || 0,
          messages: [
            {
              id: `voice-u-${firstCmd.id}`,
              sender: "user" as const,
              text: userText,
              timestamp: firstCmd.created_at,
              isSimulated: true,
            },
            {
              id: `voice-b-${lastCmd.id}`,
              sender: "sabda" as const,
              text: botText,
              timestamp: lastCmd.acked_at ?? lastCmd.created_at,
              actionBadge: `Xiaozhi AI | set_lampu (${badgeTarget})`,
              isSimulated: true,
            },
          ] as ChatMessage[],
        };
      });

      const generatedSensorTurns = action.activities
        .filter((a) => a.category === "voice" && a.title.startsWith("Cek suhu"))
        .slice(0, 10)
        .map((a) => {
          const detailStr = a.detail ?? "";
          const match = detailStr.match(/Suhu\s+([\d.]+)\s*C,\s*Kelembapan\s+([\d.]+)\s*%RH/i);
          const replyText = match
            ? `Suhu ruangan saat ini ${match[1]} °C dengan kelembapan ${match[2]} %RH (dibaca dari DHT22).`
            : detailStr || a.title;
          return {
            sortMs: Date.parse(a.timestamp) || 0,
            messages: [
              {
                id: `voice-suhu-u-${a.id}`,
                sender: "user" as const,
                text: "Sabda, berapa suhu dan kelembapan ruangan sekarang?",
                timestamp: a.timestamp,
                isSimulated: true,
              },
              {
                id: `voice-suhu-b-${a.id}`,
                sender: "sabda" as const,
                text: replyText,
                timestamp: a.timestamp,
                actionBadge: "Xiaozhi AI | baca_suhu (DHT22)",
                isSimulated: true,
              },
            ] as ChatMessage[],
          };
        });

      const generatedVoiceChats: ChatMessage[] = [
        ...generatedLampTurns,
        ...generatedSensorTurns,
      ]
        .sort((a, b) => a.sortMs - b.sortMs)
        .slice(-20)
        .flatMap((turn) => turn.messages);

      const hasLiveVoiceChats = generatedVoiceChats.length > 0;

      return {
        ...state,
        backendConnected: true,
        isSimulated: !hasTelemetry,
        lamps: nextLamps,
        pendingLamps: nextPending,
        commands: action.commands,
        sensorReadings: hasTelemetry ? readings : state.sensorReadings,
        sensorStatus: action.latest?.status ?? "disconnected",
        activities: action.activities,
        devices: mergedDevices,
        chatMessages: hasLiveVoiceChats ? generatedVoiceChats : state.chatMessages,
        hasLiveVoiceChats,
        lastUpdatedMs: action.syncedMs,
        lastUpdatedIso: action.latest?.timestamp ?? toWibIsoString(new Date(action.syncedMs)),
      };
    }

    case "BACKEND_OFFLINE":
    case "ENTER_DEMO_MODE": {
      const enteringFromLive = state.backendConnected || !state.isSimulated;
      const hasReadings = !enteringFromLive && state.sensorReadings.length >= 6;
      const demoReadings = hasReadings
        ? state.sensorReadings
        : generateSensorHistory("1h", state.lamps).data;
      const demoActivities =
        !enteringFromLive && state.activities.length > 0
          ? state.activities
          : createInitialActivities().data;
      const demoCommands =
        !enteringFromLive && state.commands.length > 0
          ? state.commands
          : createInitialLampCommands().data;
      const demoDevices = getMockDevices().data;
      const demoChats = enteringFromLive
        ? createInitialChatMessages().data
        : state.chatMessages;
      const nowMs = Date.now();
      return {
        ...state,
        backendConnected: false,
        isSimulated: true,
        sensorReadings: demoReadings,
        sensorStatus: "ok",
        activities: demoActivities,
        commands: demoCommands,
        devices: demoDevices,
        chatMessages: demoChats,
        hasLiveVoiceChats: false,
        lastUpdatedMs: nowMs,
        lastUpdatedIso: toWibIsoString(new Date(nowMs)),
      };
    }

    case "LIVE_UNREACHABLE": {
      return {
        ...state,
        backendConnected: false,
        isSimulated: false,
        sensorStatus: "disconnected",
      };
    }

    case "COMMAND_PENDING": {
      return {
        ...state,
        pendingLamps: {
          ...state.pendingLamps,
          [action.command.lampu]: true,
        },
        commands: [action.command, ...state.commands].slice(0, 50),
      };
    }

    case "COMMANDS_QUEUED": {
      const nextPending = { ...state.pendingLamps };
      action.commands.forEach((c) => {
        if (c.state === "pending") nextPending[c.lampu] = true;
      });
      const existingIds = new Set(action.commands.map((c) => c.id));
      const merged = [
        ...action.commands,
        ...state.commands.filter((c) => !existingIds.has(c.id)),
      ].slice(0, 50);
      return {
        ...state,
        pendingLamps: nextPending,
        commands: merged,
      };
    }

    case "COMMAND_ACKED": {
      const target = state.commands.find((c) => c.id === action.commandId);
      if (!target) return state;

      const updatedCommands = state.commands.map((c) =>
        c.id === action.commandId
          ? { ...c, state: "acked" as const, acked_at: action.ackedAt }
          : c
      );

      const nextLamps: LampStateMap = {
        ...state.lamps,
        [target.lampu]: target.nyala,
      };

      const stillPending = updatedCommands.some(
        (c) => c.lampu === target.lampu && c.state === "pending"
      );

      return {
        ...state,
        lamps: nextLamps,
        pendingLamps: {
          ...state.pendingLamps,
          [target.lampu]: stillPending,
        },
        commands: updatedCommands,
        lastUpdatedMs: Date.now(),
        lastUpdatedIso: action.ackedAt,
      };
    }

    case "COMMAND_FAILED": {
      const target = state.commands.find((c) => c.id === action.commandId);
      if (!target) return state;

      const updatedCommands = state.commands.map((c) =>
        c.id === action.commandId ? { ...c, state: "failed" as const } : c
      );

      const stillPending = updatedCommands.some(
        (c) => c.lampu === target.lampu && c.state === "pending"
      );

      return {
        ...state,
        pendingLamps: {
          ...state.pendingLamps,
          [target.lampu]: stillPending,
        },
        commands: updatedCommands,
      };
    }

    case "APPEND_SENSOR_READING": {
      const nextReadings = [...state.sensorReadings, action.reading].slice(-96);
      const nextDevices = state.devices.map((d) =>
        d.reportsTelemetry
          ? {
            ...d,
            lastSeen: action.reading.timestamp,
            connectionStatus:
              state.sensorStatus === "disconnected"
                ? ("offline" as const)
                : ("online" as const),
          }
          : d
      );

      return {
        ...state,
        sensorReadings: nextReadings,
        devices: nextDevices,
        lastUpdatedMs: action.updatedMs,
        lastUpdatedIso: action.reading.timestamp,
      };
    }

    case "SET_SENSOR_STATUS": {
      const nextDevices = state.devices.map((d) =>
        d.reportsTelemetry
          ? {
            ...d,
            connectionStatus:
              action.status === "disconnected"
                ? ("offline" as const)
                : ("online" as const),
          }
          : d
      );
      return {
        ...state,
        sensorStatus: action.status,
        devices: nextDevices,
      };
    }

    case "ADD_ACTIVITY": {
      return {
        ...state,
        activities: [action.activity, ...state.activities].slice(0, 300),
      };
    }

    case "ADD_CHAT_MESSAGES": {
      return {
        ...state,
        chatMessages: [...state.chatMessages, ...action.messages],
      };
    }

    case "UPDATE_SETTINGS": {
      return {
        ...state,
        settings: {
          ...state.settings,
          ...action.payload,
        },
      };
    }

    default:
      return state;
  }
}

interface DeviceContextValue extends DeviceState {
  dataSourceMode: DataSourceMode;
  setDataSourceMode: (mode: DataSourceMode) => void;
  latestSensor: SensorReading;
  previousSensor: SensorReading | undefined;
  activeLampCount: number;
  toggleLamp: (
    lamp: LampKey,
    targetState?: boolean,
    source?: CommandSource
  ) => void;
  toggleAllLamps: (targetState: boolean) => void;
  simulateVoiceCommand: (options: {
    promptText: string;
    actionType: "lamp" | "temperature";
    lamp?: LampKey;
    nyala?: boolean;
  }) => void;
  setSensorStatus: (status: SensorStatus) => void;
  retrySensorSync: () => void;
  updateSettings: (payload: Partial<AppSettings>) => void;
}

const DeviceStateContext = createContext<DeviceContextValue | null>(null);

export function DeviceStateProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { actorLabel } = useAuth();
  const [state, dispatch] = useReducer(deviceReducer, undefined, createInitialState);
  const nextCommandIdRef = useRef(106);
  const settingsRef = useRef(state.settings);
  const lampsRef = useRef(state.lamps);
  const sensorReadingsRef = useRef(state.sensorReadings);
  const sensorStatusRef = useRef(state.sensorStatus);
  const backendConnectedRef = useRef(state.backendConnected);
  const actorLabelRef = useRef(actorLabel);
  const prevCommandsRef = useRef<Map<number, string>>(new Map());

  useEffect(() => {
    actorLabelRef.current = actorLabel;
  }, [actorLabel]);

  useEffect(() => {
    settingsRef.current = state.settings;
  }, [state.settings]);

  // Load saved ESP32-S3 IP & DataSourceMode from localStorage on client mount
  useEffect(() => {
    try {
      const savedIp = window.localStorage.getItem("sabda_s3_ip") ?? "";
      const savedMode = window.localStorage.getItem("sabda_data_mode");
      const updates: Partial<AppSettings> = {};
      if (savedIp) updates.s3IpAddress = savedIp;
      if (savedMode === "live" || savedMode === "demo") {
        updates.dataSourceMode = savedMode;
      }
      if (Object.keys(updates).length > 0) {
        dispatch({ type: "UPDATE_SETTINGS", payload: updates });
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    lampsRef.current = state.lamps;
  }, [state.lamps]);

  useEffect(() => {
    sensorReadingsRef.current = state.sensorReadings;
  }, [state.sensorReadings]);

  useEffect(() => {
    sensorStatusRef.current = state.sensorStatus;
  }, [state.sensorStatus]);

  useEffect(() => {
    backendConnectedRef.current = state.backendConnected;
  }, [state.backendConnected]);

  const s3PingRef = useRef<{
    status: "online" | "offline" | "standby";
    latencyMs: number | null;
  }>({ status: "standby", latencyMs: null });

  const syncFromGateway = useCallback(async (overrideMode?: DataSourceMode) => {
    const mode = overrideMode ?? settingsRef.current.dataSourceMode;

    // Mode Demo manual: langsung jalankan simulasi lokal tanpa error
    if (mode === "demo") {
      dispatch({ type: "ENTER_DEMO_MODE" });
      if (sensorStatusRef.current !== "disconnected") {
        const prev =
          sensorReadingsRef.current[sensorReadingsRef.current.length - 1];
        const next = generateNextSimulatedReading(prev, lampsRef.current);
        dispatch({
          type: "APPEND_SENSOR_READING",
          reading: next.data,
          updatedMs: Date.now(),
        });
      }
      return;
    }

    try {
      const s3Ip = settingsRef.current.s3IpAddress.trim();
      if (!s3Ip) {
        s3PingRef.current = { status: "standby", latencyMs: null };
      } else {
        const ctrl = new AbortController();
        const timer = window.setTimeout(() => ctrl.abort(), 5000);
        void fetch(`/api/s3-ping?ip=${encodeURIComponent(s3Ip)}`, {
          signal: ctrl.signal,
        })
          .then((r) => (r.ok ? r.json() : null))
          .then((parsed: { configured?: boolean; online?: boolean; latencyMs?: number | null } | null) => {
            if (parsed?.configured) {
              s3PingRef.current = {
                status: parsed.online ? "online" : "offline",
                latencyMs: parsed.latencyMs ?? null,
              };
            } else if (parsed !== null) {
              s3PingRef.current = { status: "offline", latencyMs: null };
            }
          })
          .catch(() => { })
          .finally(() => window.clearTimeout(timer));
      }

      const [latest, history, commands, activities, devices] =
        await Promise.all([
          fetchLiveTelemetryLatest(),
          fetchLiveTelemetryHistory("24h"),
          fetchLiveCommands(),
          fetchLiveActivities(50),
          fetchLiveDevices(),
        ]);

      // Notify transitions pending -> acked / failed from real ESP32 V1
      commands.forEach((cmd) => {
        const prevState = prevCommandsRef.current.get(cmd.id);
        if (prevState === "pending" && cmd.state === "acked") {
          const label = LAMP_LABELS[cmd.lampu];
          if (settingsRef.current.notifyLampChanges) {
            toast.success(
              `Lampu ${label} ${cmd.nyala ? "dinyalakan" : "dimatikan"}`,
              { description: `Terkonfirmasi langsung oleh ESP32 V1 (#${cmd.id}).` }
            );
          }
        } else if (prevState === "pending" && cmd.state === "failed") {
          const label = LAMP_LABELS[cmd.lampu];
          toast.error(`Perintah Lampu ${label} gagal (#${cmd.id})`, {
            description: "ESP32 V1 tidak mengirim konfirmasi dalam batas waktu.",
          });
        }
        prevCommandsRef.current.set(cmd.id, cmd.state);
      });

      const { status: s3PingStatus, latencyMs: s3PingLatencyMs } = s3Ip
        ? s3PingRef.current
        : { status: "standby" as const, latencyMs: null };

      dispatch({
        type: "SYNC_FROM_BACKEND",
        latest,
        history,
        commands,
        activities,
        devices,
        syncedMs: Date.now(),
        s3PingStatus,
        s3PingLatencyMs,
      });
    } catch {
      // Jika Live gagal, otomatis pindah langsung ke Mode Demo
      dispatch({ type: "UPDATE_SETTINGS", payload: { dataSourceMode: "demo" } });
      dispatch({ type: "BACKEND_OFFLINE" });
      if (sensorStatusRef.current === "disconnected") return;
      const prev = sensorReadingsRef.current[sensorReadingsRef.current.length - 1];
      const next = generateNextSimulatedReading(prev, lampsRef.current);
      dispatch({
        type: "APPEND_SENSOR_READING",
        reading: next.data,
        updatedMs: Date.now(),
      });
    }
  }, []);

  // Sync segera saat halaman dashboard dibuka
  useEffect(() => {
    void syncFromGateway();
  }, [syncFromGateway]);

  // Polling 5 detik normal, atau 1.5 detik saat ada perintah pending agar ack cepat tampil
  const hasAnyPending = Object.values(state.pendingLamps).some(Boolean);
  usePolling(
    () => {
      void syncFromGateway();
    },
    hasAnyPending ? 1500 : state.settings.pollingIntervalMs,
    true
  );

  const executeSingleLampCommand = useCallback(
    async (lamp: LampKey, nyala: boolean, source: CommandSource = "dashboard") => {
      const roomLabel = LAMP_LABELS[lamp];
      const actionVerb = nyala ? "dinyalakan" : "dimatikan";

      // Jika mode uji gagal aktif di Settings, simulasikan failed
      if (settingsRef.current.simulateCommandFailure) {
        const commandId = nextCommandIdRef.current++;
        const res = await sendLampCommand({ id: commandId, lampu: lamp, nyala, source });
        dispatch({ type: "COMMAND_PENDING", command: res.data });
        window.setTimeout(() => {
          dispatch({ type: "COMMAND_FAILED", commandId });
          toast.error(`Perintah Lampu ${roomLabel} gagal`, {
            description: "Mode simulasi perintah gagal sedang aktif di Settings.",
          });
        }, 1500);
        return;
      }

      // Jalur LIVE ke backend gateway dan ESP32 V1
      const currentMode = settingsRef.current.dataSourceMode;
      if (currentMode !== "demo" && backendConnectedRef.current) {
        try {
          const queued = await postLiveRelayCommand({
            lampu: lamp,
            nyala,
            source,
            actor: actorLabelRef.current,
          });
          queued.forEach((c) => prevCommandsRef.current.set(c.id, c.state));
          dispatch({ type: "COMMANDS_QUEUED", commands: queued });
          window.setTimeout(() => void syncFromGateway(), 250);
          toast.info(`Mengirim perintah Lampu ${roomLabel}...`, {
            description: "Menunggu eksekusi dan konfirmasi dari ESP32 V1.",
          });
          return;
        } catch {
          // Live gagal: otomatis beralih ke Demo dan tetap eksekusi perintah
          dispatch({ type: "UPDATE_SETTINGS", payload: { dataSourceMode: "demo" } });
          dispatch({ type: "BACKEND_OFFLINE" });
        }
      }

      // Jalur fallback Mode Demo lokal
      const commandId = nextCommandIdRef.current++;
      const res = await sendLampCommand({ id: commandId, lampu: lamp, nyala, source });
      dispatch({ type: "COMMAND_PENDING", command: res.data });

      window.setTimeout(() => {
        const nowIso = toWibIsoString();
        const actor = actorLabelRef.current;
        dispatch({ type: "COMMAND_ACKED", commandId, ackedAt: nowIso });
        dispatch({
          type: "ADD_ACTIVITY",
          activity: {
            id: `act-${Date.now()}-${commandId}`,
            category: "lamp",
            title: `Lampu ${roomLabel} ${actionVerb} oleh ${actor}`,
            detail: `Perintah #${commandId} (${source === "voice" ? "perintah suara" : "dashboard"}) terkonfirmasi (Mode Demo).`,
            timestamp: nowIso,
            device_id: "sabda-node-01",
          },
        });
        if (settingsRef.current.notifyLampChanges) {
          toast.success(`Lampu ${roomLabel} ${actionVerb}`, {
            description: `Dijalankan oleh ${actor} (Mode Demo).`,
          });
        }
      }, 900);
    },
    [syncFromGateway]
  );

  const toggleLamp = useCallback(
    (lamp: LampKey, targetState?: boolean, source: CommandSource = "dashboard") => {
      if (state.pendingLamps[lamp]) return;
      const nextValue = targetState ?? !lampsRef.current[lamp];
      void executeSingleLampCommand(lamp, nextValue, source);
    },
    [executeSingleLampCommand, state.pendingLamps]
  );

  const toggleAllLamps = useCallback(
    async (targetState: boolean) => {
      const currentMode = settingsRef.current.dataSourceMode;
      if (
        currentMode !== "demo" &&
        backendConnectedRef.current &&
        !settingsRef.current.simulateCommandFailure
      ) {
        try {
          const queued = await postLiveRelayCommand({
            lampu: "semua",
            nyala: targetState,
            source: "dashboard",
            actor: actorLabelRef.current,
          });
          queued.forEach((c) => prevCommandsRef.current.set(c.id, c.state));
          dispatch({ type: "COMMANDS_QUEUED", commands: queued });
          window.setTimeout(() => void syncFromGateway(), 250);
          toast.info(
            targetState
              ? "Mengirim perintah Nyalakan Semua Lampu..."
              : "Mengirim perintah Matikan Semua Lampu...",
            { description: "3 perintah masuk antrean ESP32 V1." }
          );
          return;
        } catch {
          dispatch({ type: "UPDATE_SETTINGS", payload: { dataSourceMode: "demo" } });
          dispatch({ type: "BACKEND_OFFLINE" });
        }
      }

      LAMP_KEYS.forEach((lamp) => {
        void executeSingleLampCommand(lamp, targetState, "dashboard");
      });
    },
    [executeSingleLampCommand, syncFromGateway]
  );

  const simulateVoiceCommand = useCallback(
    (options: {
      promptText: string;
      actionType: "lamp" | "temperature";
      lamp?: LampKey;
      nyala?: boolean;
    }) => {
      const now = Date.now();
      const userTs = toWibIsoString(new Date(now));
      const botTs = toWibIsoString(new Date(now + 400));

      if (options.actionType === "temperature") {
        const latest =
          sensorReadingsRef.current[sensorReadingsRef.current.length - 1];
        const tempText =
          latest?.temperature !== null && latest?.temperature !== undefined
            ? `${latest.temperature.toFixed(1)} C`
            : "belum terbaca (cek sensor DHT22)";
        const humText =
          latest?.humidity !== null && latest?.humidity !== undefined
            ? `${latest.humidity} %RH`
            : "belum terbaca";

        dispatch({
          type: "ADD_CHAT_MESSAGES",
          messages: [
            {
              id: `msg-u-${now}`,
              sender: "user",
              text: options.promptText,
              timestamp: userTs,
              isSimulated: true,
            },
            {
              id: `msg-b-${now}`,
              sender: "sabda",
              text: `Suhu ruangan saat ini ${tempText} dengan kelembapan ${humText}.`,
              timestamp: botTs,
              actionBadge: "Simulasi baca_suhu",
              isSimulated: true,
            },
          ],
        });

        toast.info("Simulasi perintah suara baca_suhu dijalankan", {
          description: `Suhu ${tempText}, Kelembapan ${humText}.`,
        });
        return;
      }

      const targetLamp: LampKey = options.lamp ?? "kamar";
      const nextState = options.nyala ?? !lampsRef.current[targetLamp];
      const roomLabel = LAMP_LABELS[targetLamp];

      dispatch({
        type: "ADD_CHAT_MESSAGES",
        messages: [
          {
            id: `msg-u-${now}`,
            sender: "user",
            text: options.promptText,
            timestamp: userTs,
            isSimulated: true,
          },
          {
            id: `msg-b-${now}`,
            sender: "sabda",
            text: `Baik, perintah set_lampu untuk ${nextState ? "menyalakan" : "mematikan"} lampu ${roomLabel} sedang diteruskan ke ESP32 V1.`,
            timestamp: botTs,
            actionBadge: `set_lampu (${roomLabel})`,
            isSimulated: true,
          },
        ],
      });

      void executeSingleLampCommand(targetLamp, nextState, "voice");
    },
    [executeSingleLampCommand]
  );

  const setSensorStatus = useCallback((status: SensorStatus) => {
    dispatch({ type: "SET_SENSOR_STATUS", status });
  }, []);

  const retrySensorSync = useCallback(() => {
    void syncFromGateway();
    toast.info("Menyinkronkan ulang data dari ESP32 V1...");
  }, [syncFromGateway]);

  const updateSettings = useCallback((payload: Partial<AppSettings>) => {
    if (typeof payload.s3IpAddress === "string") {
      try {
        window.localStorage.setItem("sabda_s3_ip", payload.s3IpAddress.trim());
      } catch {
        // ignore storage errors
      }
    }
    if (payload.dataSourceMode) {
      try {
        window.localStorage.setItem("sabda_data_mode", payload.dataSourceMode);
      } catch {
        // ignore storage errors
      }
    }
    dispatch({ type: "UPDATE_SETTINGS", payload });
  }, []);

  const setDataSourceMode = useCallback(
    (mode: DataSourceMode) => {
      updateSettings({ dataSourceMode: mode });
      void syncFromGateway(mode);
      const labels: Record<DataSourceMode, string> = {
        live: "Beralih ke Mode Live (PostgreSQL dan ESP32 V1)",
        demo: "Mode Demo aktif (Simulasi lokal)",
      };
      toast.info(labels[mode]);
    },
    [syncFromGateway, updateSettings]
  );

  const value = useMemo<DeviceContextValue>(() => {
    const latestSensor =
      state.sensorReadings[state.sensorReadings.length - 1] ??
      generateNextSimulatedReading(undefined, state.lamps).data;
    const previousSensor =
      state.sensorReadings.length > 1
        ? state.sensorReadings[state.sensorReadings.length - 2]
        : undefined;
    const activeLampCount = LAMP_KEYS.filter((k) => state.lamps[k]).length;

    return {
      ...state,
      dataSourceMode: state.settings.dataSourceMode,
      setDataSourceMode,
      latestSensor,
      previousSensor,
      activeLampCount,
      toggleLamp,
      toggleAllLamps,
      simulateVoiceCommand,
      setSensorStatus,
      retrySensorSync,
      updateSettings,
    };
  }, [
    state,
    setDataSourceMode,
    toggleLamp,
    toggleAllLamps,
    simulateVoiceCommand,
    setSensorStatus,
    retrySensorSync,
    updateSettings,
  ]);

  return (
    <DeviceStateContext.Provider value={value}>
      {children}
    </DeviceStateContext.Provider>
  );
}

export function useDeviceState() {
  const ctx = useContext(DeviceStateContext);
  if (!ctx) {
    throw new Error("useDeviceState harus dipanggil di dalam DeviceStateProvider");
  }
  return ctx;
}
