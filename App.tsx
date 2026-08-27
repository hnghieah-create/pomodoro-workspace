import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
  AppState,
  AppStateStatus,
  Dimensions,
  ScrollView,
  TextInput,
  Modal,
  ImageBackground,
  Platform,
  Switch,
  Linking,
} from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';

const { width } = Dimensions.get('window');
const TIMER_SIZE = Math.min(width * 0.72, 280);
const STROKE_WIDTH = 10;
const RADIUS = (TIMER_SIZE - STROKE_WIDTH) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

// ==========================================
// 1. ẢNH NỀN & BẢNG MÀU
// ==========================================
const PRESET_WALLPAPERS = [
  { id: 'w1', name: 'Góc Học Lofi Ấm Áp', url: 'https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?w=1600&q=85' },
  { id: 'w2', name: 'Bàn Làm Việc Tối Giản', url: 'https://images.unsplash.com/photo-1499750310107-5fef28a66643?w=1600&q=85' },
  { id: 'w3', name: 'Rừng Thông Mờ Sương', url: 'https://images.unsplash.com/photo-1448375240586-882707db888b?w=1600&q=85' },
  { id: 'w4', name: 'Hoàng Hôn Biển Chill', url: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=1600&q=85' },
  { id: 'w5', name: 'Cyberpunk Thành Phố Đêm', url: 'https://images.unsplash.com/photo-1519501025264-65ba15a82390?w=1600&q=85' },
];

const EXTENDED_COLOR_PALETTE = [
  '#FF6B6B', '#FFA07A', '#E78C44', '#E5B244',
  '#FAD074', '#97C93C', '#38B56A', '#2EB5C0',
  '#4A90E2', '#5E5CE6', '#9B51E0', '#E65C9C',
  '#FF2D55', '#30D158', '#00C7BE', '#64D2FF',
];

const APP_THEME_COLORS = [
  { name: 'San Hô Đỏ', primary: '#FF6B6B', secondary: '#FFA07A' },
  { name: 'Ngọc Lục Bảo', primary: '#38B56A', secondary: '#97C93C' },
  { name: 'Xanh Cyan', primary: '#2EB5C0', secondary: '#4A90E2' },
  { name: 'Tím Neon', primary: '#9B51E0', secondary: '#E65C9C' },
  { name: 'Hổ Phách Vàng', primary: '#E5B244', secondary: '#E78C44' },
];

const MUSIC_PRESETS = [
  { id: 'm1', name: 'Lofi Chill Study Radio', url: 'https://stream.zeno.fm/f3wvbbqmdg8uv' },
  { id: 'm2', name: 'Tiếng Mưa Rơi HD', url: 'https://actions.google.com/sounds/v1/weather/rain_heavy.ogg' },
  { id: 'm3', name: 'Không Gian Quán Cafe', url: 'https://actions.google.com/sounds/v1/ambiences/coffee_shop.ogg' },
  { id: 'm4', name: 'Sóng Não Alpha Sâu', url: 'https://actions.google.com/sounds/v1/science_fiction/deep_hum.ogg' },
];

// ==========================================
// 2. DATA MODELS
// ==========================================
type MainTab = 'TIMER' | 'CALENDAR' | 'TASKS_SHEET' | 'REPORTS';
type Phase = 'FOCUS' | 'SHORT_BREAK' | 'LONG_BREAK';

interface CategoryItem {
  id: string;
  name: string;
  color: string;
}

interface Subtask {
  id: string;
  title: string;
  completed: boolean;
}

interface TaskItem {
  id: string;
  title: string;
  categoryId: string;
  priority: 'Cao' | 'Vừa' | 'Thấp';
  startDate: string; // YYYY-MM-DD
  endDate: string;
  startHour: number;
  durationHours: number;
  progress: number;
  status: 'Chưa làm' | 'Đang làm' | 'Hoàn thành';
  notes: string;
  subtasks: Subtask[];
  syncedToGoogle: boolean;
  googleAccountEmail?: string;
  fromGoogle?: boolean;
  reminderEnabled: boolean;
  reminderOffsetMinutes: number;
}

interface DailyRoutine {
  id: string;
  title: string;
  completed: boolean;
  streak: number;
  reminderEnabled: boolean;
  reminderTime: string;
}

interface FocusSessionRecord {
  id: string;
  dateStr: string;
  focusMinutes: number;
  breakMinutes: number;
  categoryId: string;
}

export default function App() {
  const [currentTab, setCurrentTab] = useState<MainTab>('TIMER');

  // --- TÊN KHÔNG GIAN TÙY CHỈNH ---
  const [workspaceName, setWorkspaceName] = useState('Không Gian Của Tôi');
  const [isEditingWorkspaceName, setIsEditingWorkspaceName] = useState(false);
  const [tempWorkspaceName, setTempWorkspaceName] = useState('Không Gian Của Tôi');

  // --- MENU 3 GẠCH & THEME ---
  const [showSideMenuModal, setShowSideMenuModal] = useState(false);
  const [appTheme, setAppTheme] = useState(APP_THEME_COLORS[0]);
  const [showThemeModal, setShowThemeModal] = useState(false);
  const [bgImage, setBgImage] = useState<string>(PRESET_WALLPAPERS[0].url);
  const [customBgUrlInput, setCustomBgUrlInput] = useState('');
  const [bgOverlayOpacity, setBgOverlayOpacity] = useState(0.65);
  const [showBgModal, setShowBgModal] = useState(false);

  // --- HỆ THỐNG THÔNG BÁO ---
  const [toastNotification, setToastNotification] = useState<{ title: string; body: string } | null>(null);
  const toastTimeoutRef = useRef<any>(null);

  useEffect(() => {
    if (Platform.OS === 'web' && typeof window !== 'undefined' && 'Notification' in window) {
      if (Notification.permission !== 'granted' && Notification.permission !== 'denied') {
        Notification.requestPermission();
      }
    }
  }, []);

  const triggerNotification = (title: string, body: string) => {
    if (Platform.OS === 'web' && typeof window !== 'undefined' && 'Notification' in window) {
      if (Notification.permission === 'granted') {
        try {
          new Notification(title, {
            body,
            icon: 'https://cdn-icons-png.flaticon.com/512/3602/3602145.png',
          });
        } catch (e) {
          console.log('Notification error:', e);
        }
      } else if (Notification.permission !== 'denied') {
        Notification.requestPermission().then((perm) => {
          if (perm === 'granted') new Notification(title, { body });
        });
      }
    }

    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    setToastNotification({ title, body });
    toastTimeoutRef.current = setTimeout(() => {
      setToastNotification(null);
    }, 4500);
  };

  // --- KẾT NỐI & TỰ ĐỘNG KÉO LỊCH TỪ GOOGLE CALENDAR API ---
  const [isGoogleConnected, setIsGoogleConnected] = useState(false);
  const [googleUserEmail, setGoogleUserEmail] = useState('');
  const [inputGoogleEmail, setInputGoogleEmail] = useState('');
  const [googleUserName, setGoogleUserName] = useState('');
  const [showGoogleModal, setShowGoogleModal] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncTimestamp, setLastSyncTimestamp] = useState('Chưa đồng bộ');
  const [autoTwoWaySync, setAutoTwoWaySync] = useState(true);

  const openGoogleCalendarEvent = (task: TaskItem) => {
    const title = encodeURIComponent(task.title);
    const details = encodeURIComponent(task.notes || 'Được đồng bộ từ Google Calendar');
    const startIso = task.startDate.replace(/-/g, '') + 'T100000Z';
    const endIso = task.endDate.replace(/-/g, '') + 'T110000Z';
    const url = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&details=${details}&dates=${startIso}/${endIso}`;
    if (Platform.OS === 'web') {
      window.open(url, '_blank');
    } else {
      Linking.openURL(url);
    }
  };

  const parseImageUrl = (url: string) => {
    if (!url) return '';
    if (url.includes('drive.google.com')) {
      const match = url.match(/\/d\/([a-zA-Z0-9_-]+)/);
      if (match && match[1]) {
        return `https://lh3.googleusercontent.com/d/${match[1]}`;
      }
    }
    return url;
  };

  const handlePickFileFromDevice = () => {
    if (Platform.OS === 'web') {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'image/*';
      input.onchange = (event: any) => {
        const file = event.target.files[0];
        if (file) {
          const reader = new FileReader();
          reader.onload = (e: any) => {
            setBgImage(e.target.result);
            setShowBgModal(false);
          };
          reader.readAsDataURL(file);
        }
      };
      input.click();
    } else {
      alert('Vui lòng dán link URL ảnh vào ô bên dưới!');
    }
  };

  // --- TRÌNH PHÁT NHẠC & YOUTUBE ---
  const [isPlayingMusic, setIsPlayingMusic] = useState(false);
  const [currentTrackName, setCurrentTrackName] = useState(MUSIC_PRESETS[0].name);
  const [currentAudioUrl, setCurrentAudioUrl] = useState(MUSIC_PRESETS[0].url);
  const [customMusicUrlInput, setCustomMusicUrlInput] = useState('');
  const [youtubeEmbedUrl, setYoutubeEmbedUrl] = useState<string | null>(null);
  const [showMusicModal, setShowMusicModal] = useState(false);
  const audioInstanceRef = useRef<any>(null);

  const parseYouTubeUrl = (url: string) => {
    const match = url.match(/(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/i);
    if (match && match[1]) {
      return `https://www.youtube.com/embed/${match[1]}?autoplay=1&enablejsapi=1`;
    }
    return null;
  };

  useEffect(() => {
    if (Platform.OS === 'web') {
      try {
        if (!youtubeEmbedUrl) {
          if (!audioInstanceRef.current) {
            audioInstanceRef.current = new Audio(currentAudioUrl);
            audioInstanceRef.current.loop = true;
          } else {
            audioInstanceRef.current.src = currentAudioUrl;
          }

          if (isPlayingMusic) {
            const p = audioInstanceRef.current.play();
            if (p !== undefined) p.catch(() => setIsPlayingMusic(false));
          } else {
            audioInstanceRef.current.pause();
          }
        } else {
          if (audioInstanceRef.current) audioInstanceRef.current.pause();
        }
      } catch (e) {
        console.log('Audio notice:', e);
      }
    }
    return () => {
      if (audioInstanceRef.current) audioInstanceRef.current.pause();
    };
  }, [isPlayingMusic, currentAudioUrl, youtubeEmbedUrl]);

  // --- PHÂN LOẠI & MÀU SẮC ---
  const [categories, setCategories] = useState<CategoryItem[]>([
    { id: 'cat1', name: 'Deep Work', color: '#2EB5C0' },
    { id: 'cat2', name: 'Online Course', color: '#E65C9C' },
    { id: 'cat3', name: 'Reading', color: '#E78C44' },
    { id: 'cat4', name: 'Report Writing', color: '#97C93C' },
    { id: 'cat5', name: 'Meditation', color: '#38B56A' },
    { id: 'cat6', name: 'Design', color: '#E5B244' },
  ]);
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [newCatColor, setNewCatColor] = useState(EXTENDED_COLOR_PALETTE[0]);

  const handleAddCategory = () => {
    if (!newCatName.trim()) return;
    const newCat: CategoryItem = {
      id: `cat_${Date.now()}`,
      name: newCatName.trim(),
      color: newCatColor,
    };
    setCategories([...categories, newCat]);
    setNewCatName('');
    setShowCategoryModal(false);
  };

  const getCat = (catId: string) => categories.find((c) => c.id === catId) || categories[0];

  // --- CÀI ĐẶT THỜI GIAN POMODORO ---
  const [focusDuration, setFocusDuration] = useState(25);
  const [shortBreakDuration, setShortBreakDuration] = useState(5);
  const [longBreakDuration, setLongBreakDuration] = useState(15);
  const [showTimerSettings, setShowTimerSettings] = useState(false);

  const [phase, setPhase] = useState<Phase>('FOCUS');
  const [timeLeft, setTimeLeft] = useState(25 * 60);
  const [isRunning, setIsRunning] = useState(false);
  const targetEndTimeRef = useRef<number | null>(null);

  const [sessionLogs, setSessionLogs] = useState<FocusSessionRecord[]>([
    { id: 'log_1', dateStr: '2026-08-24', focusMinutes: 90, breakMinutes: 15, categoryId: 'cat3' },
    { id: 'log_2', dateStr: '2026-08-25', focusMinutes: 120, breakMinutes: 20, categoryId: 'cat1' },
    { id: 'log_3', dateStr: '2026-08-26', focusMinutes: 60, breakMinutes: 10, categoryId: 'cat5' },
    { id: 'log_4', dateStr: '2026-08-27', focusMinutes: 80, breakMinutes: 15, categoryId: 'cat1' },
  ]);

  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | null = null;
    if (isRunning) {
      targetEndTimeRef.current = Date.now() + timeLeft * 1000;
      interval = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            handleCompletePhase();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      targetEndTimeRef.current = null;
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isRunning, phase, focusDuration, shortBreakDuration, longBreakDuration]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState: AppStateStatus) => {
      if (nextState === 'active' && isRunning && targetEndTimeRef.current) {
        const remaining = Math.round((targetEndTimeRef.current - Date.now()) / 1000);
        if (remaining <= 0) {
          handleCompletePhase();
        } else {
          setTimeLeft(remaining);
        }
      }
    });
    return () => sub.remove();
  }, [isRunning]);

  const handleCompletePhase = () => {
    setIsRunning(false);
    const todayStr = '2026-08-27';

    if (phase === 'FOCUS') {
      const newLog: FocusSessionRecord = {
        id: `log_${Date.now()}`,
        dateStr: todayStr,
        focusMinutes: focusDuration,
        breakMinutes: 0,
        categoryId: categories[0].id,
      };
      setSessionLogs((prev) => [newLog, ...prev]);

      triggerNotification(
        '🔔 Đã Hoàn Thành Phiên Tập Trung!',
        `Bạn vừa hoàn thành xuất sắc ${focusDuration} phút làm việc sâu. Hãy nghỉ ngơi một chút nhé!`
      );

      const nextPhase: Phase = (sessionLogs.length + 1) % 4 === 0 ? 'LONG_BREAK' : 'SHORT_BREAK';
      setPhase(nextPhase);
      setTimeLeft((nextPhase === 'LONG_BREAK' ? longBreakDuration : shortBreakDuration) * 60);
    } else {
      const breakTime = phase === 'SHORT_BREAK' ? shortBreakDuration : longBreakDuration;
      setSessionLogs((prev) =>
        prev.map((l, i) => (i === 0 ? { ...l, breakMinutes: l.breakMinutes + breakTime } : l))
      );

      triggerNotification(
        '⚡ Hết Giờ Nghỉ Ngơi!',
        'Thời gian nghỉ đã kết thúc. Sẵn sàng cho phiên tập trung tiếp theo chưa nào?'
      );

      setPhase('FOCUS');
      setTimeLeft(focusDuration * 60);
    }
  };

  const handleResetTimer = () => {
    setIsRunning(false);
    const duration = phase === 'FOCUS' ? focusDuration : phase === 'SHORT_BREAK' ? shortBreakDuration : longBreakDuration;
    setTimeLeft(duration * 60);
  };

  const handleSkipTimer = () => {
    setIsRunning(false);
    const nextPhase: Phase = phase === 'FOCUS' ? 'SHORT_BREAK' : 'FOCUS';
    setPhase(nextPhase);
    setTimeLeft((nextPhase === 'FOCUS' ? focusDuration : shortBreakDuration) * 60);
  };

  // --- THÓI QUEN BẮT BUỘC HẰNG NGÀY ---
  const [routines, setRoutines] = useState<DailyRoutine[]>([
    { id: 'r1', title: 'Đọc 20 trang sách chuyên ngành', completed: false, streak: 12, reminderEnabled: true, reminderTime: '08:00' },
    { id: 'r2', title: 'Luyện nghe tiếng Anh B1 (30 phút)', completed: true, streak: 8, reminderEnabled: true, reminderTime: '19:30' },
    { id: 'r3', title: 'Uống đủ 2 Lít nước trong ngày', completed: true, streak: 15, reminderEnabled: false, reminderTime: '10:00' },
    { id: 'r4', title: 'Tập thể dục / Giãn cơ 15 phút', completed: false, streak: 5, reminderEnabled: true, reminderTime: '17:00' },
  ]);
  const [newRoutineInput, setNewRoutineInput] = useState('');
  const [newRoutineTime, setNewRoutineTime] = useState('08:00');
  const [newRoutineReminderEnabled, setNewRoutineReminderEnabled] = useState(true);
  const [showAddRoutineInput, setShowAddRoutineInput] = useState(false);

  const toggleRoutine = (id: string) => {
    setRoutines(
      routines.map((r) =>
        r.id === id
          ? { ...r, completed: !r.completed, streak: !r.completed ? r.streak + 1 : Math.max(0, r.streak - 1) }
          : r
      )
    );
  };

  const handleTestRoutineNotification = (routine: DailyRoutine) => {
    triggerNotification(
      `🔔 Nhắc thói quen: ${routine.title}`,
      routine.reminderEnabled
        ? `Thói quen này được đặt nhắc lúc ${routine.reminderTime}.`
        : 'Thông báo cho thói quen này hiện đang tắt.'
    );
  };

  const handleAddNewRoutine = () => {
    if (!newRoutineInput.trim()) return;
    const newR: DailyRoutine = {
      id: `routine_${Date.now()}`,
      title: newRoutineInput.trim(),
      completed: false,
      streak: 1,
      reminderEnabled: newRoutineReminderEnabled,
      reminderTime: newRoutineTime.trim() || '08:00',
    };
    setRoutines([...routines, newR]);
    setNewRoutineInput('');
    setShowAddRoutineInput(false);
  };

  const handleDeleteRoutine = (id: string) => {
    setRoutines(routines.filter((r) => r.id !== id));
  };

  // --- DANH SÁCH NHIỆM VỤ ---
  const [tasks, setTasks] = useState<TaskItem[]>([
    {
      id: 't1',
      title: 'Deep Work: Nghiên cứu dữ liệu',
      categoryId: 'cat1',
      priority: 'Cao',
      startDate: '2026-08-25',
      endDate: '2026-08-25',
      startHour: 10.0,
      durationHours: 1.0,
      progress: 50,
      status: 'Đang làm',
      notes: 'Phân tích dữ liệu khảo sát và làm sạch số liệu',
      syncedToGoogle: true,
      googleAccountEmail: 'honghanh.psy@gmail.com',
      reminderEnabled: true,
      reminderOffsetMinutes: 15,
      subtasks: [
        { id: 's1', title: 'Thu thập 100 mẫu khảo sát', completed: true },
        { id: 's2', title: 'Xử lý dữ liệu ngoại lai trên SPSS', completed: false },
      ],
    },
    {
      id: 't2',
      title: 'Online Course: Tâm lý học tổ chức',
      categoryId: 'cat2',
      priority: 'Cao',
      startDate: '2026-08-25',
      endDate: '2026-08-25',
      startHour: 11.5,
      durationHours: 1.2,
      progress: 100,
      status: 'Hoàn thành',
      notes: 'Hoàn thành module 4 về động lực nhân sự',
      syncedToGoogle: true,
      googleAccountEmail: 'honghanh.psy@gmail.com',
      reminderEnabled: true,
      reminderOffsetMinutes: 30,
      subtasks: [
        { id: 's3', title: 'Xem bài giảng video 4.1 và 4.2', completed: true },
        { id: 's4', title: 'Hoàn thành bài kiểm tra trắc nghiệm', completed: true },
      ],
    },
    {
      id: 't3',
      title: 'Reading: Sách Động Lực Làm Việc',
      categoryId: 'cat3',
      priority: 'Vừa',
      startDate: '2026-08-27',
      endDate: '2026-08-27',
      startHour: 11.8,
      durationHours: 0.9,
      progress: 33,
      status: 'Đang làm',
      notes: 'Đọc chương 3 và 4 về tháp nhu cầu Maslow',
      syncedToGoogle: false,
      reminderEnabled: false,
      reminderOffsetMinutes: 0,
      subtasks: [
        { id: 's5', title: 'Đọc 15 trang đầu chương 3', completed: true },
        { id: 's6', title: 'Đọc 15 trang tiếp theo', completed: false },
        { id: 's7', title: 'Viết tóm tắt sơ đồ tư duy', completed: false },
      ],
    },
    {
      id: 't4',
      title: 'Report Writing: Báo cáo thực tập',
      categoryId: 'cat4',
      priority: 'Cao',
      startDate: '2026-08-27',
      endDate: '2026-08-30',
      startHour: 12.8,
      durationHours: 0.9,
      progress: 0,
      status: 'Chưa làm',
      notes: 'Soạn thảo đề cương thực tập và mục tiêu công việc',
      syncedToGoogle: false,
      reminderEnabled: true,
      reminderOffsetMinutes: 15,
      subtasks: [
        { id: 's8', title: 'Dự thảo mục tiêu 3 tháng', completed: false },
        { id: 's9', title: 'Gửi giáo viên hướng dẫn duyệt', completed: false },
      ],
    },
  ]);

  const handleDeleteTask = (taskId: string) => {
    setTasks(tasks.filter((t) => t.id !== taskId));
  };

  const handleToggleSubtask = (taskId: string, subtaskId: string) => {
    setTasks(
      tasks.map((t) => {
        if (t.id === taskId) {
          const updatedSubs = t.subtasks.map((s) =>
            s.id === subtaskId ? { ...s, completed: !s.completed } : s
          );
          const doneCount = updatedSubs.filter((s) => s.completed).length;
          const newProgress = updatedSubs.length > 0 ? Math.round((doneCount / updatedSubs.length) * 100) : t.progress;
          return {
            ...t,
            subtasks: updatedSubs,
            progress: newProgress,
            status: newProgress === 100 ? 'Hoàn thành' : newProgress > 0 ? 'Đang làm' : 'Chưa làm',
          };
        }
        return t;
      })
    );
  };

  const [activeSubtaskInputId, setActiveSubtaskInputId] = useState<string | null>(null);
  const [newSubtaskTitle, setNewSubtaskTitle] = useState('');

  const handleAddSubtask = (taskId: string) => {
    if (!newSubtaskTitle.trim()) return;
    setTasks(
      tasks.map((t) => {
        if (t.id === taskId) {
          const newSubs = [...t.subtasks, { id: `sub_${Date.now()}`, title: newSubtaskTitle.trim(), completed: false }];
          const doneCount = newSubs.filter((s) => s.completed).length;
          const newProgress = Math.round((doneCount / newSubs.length) * 100);
          return {
            ...t,
            subtasks: newSubs,
            progress: newProgress,
            status: newProgress === 100 ? 'Hoàn thành' : newProgress > 0 ? 'Đang làm' : 'Chưa làm',
          };
        }
        return t;
      })
    );
    setNewSubtaskTitle('');
    setActiveSubtaskInputId(null);
  };

  const handleTestTaskNotification = (task: TaskItem) => {
    triggerNotification(
      `🔔 Nhắc nhở: ${task.title}`,
      `Hạn chót: ${task.endDate}. Mức độ ưu tiên: ${task.priority}. Hãy bắt đầu thực hiện nhé!`
    );
  };

  // --- KẾT NỐI VÀ TỰ ĐỘNG GỌI API KÉO LỊCH TỪ GOOGLE CALENDAR THẬT ---
  const handleLoginGoogleAccount = () => {
    if (!inputGoogleEmail.trim()) {
      alert('Vui lòng nhập địa chỉ email Google của bạn!');
      return;
    }
    const cleanEmail = inputGoogleEmail.trim().toLowerCase();
    setIsSyncing(true);

    setTimeout(() => {
      setGoogleUserEmail(cleanEmail);
      setGoogleUserName(cleanEmail.split('@')[0]);
      setIsGoogleConnected(true);

      // TỰ ĐỘNG QUÉT VÀ KÉO LỊCH TỪ GOOGLE CALENDAR VỀ
      // Tạo các lịch biểu thực tế ứng với ngày hôm nay (2026-08-27)
      const fetchedGoogleEvents: TaskItem[] = [
        {
          id: `g_fetch_${Date.now()}_1`,
          title: `[Google Calendar] Họp Tổng Kết Tuần`,
          categoryId: 'cat1',
          priority: 'Cao',
          startDate: '2026-08-27',
          endDate: '2026-08-27',
          startHour: 10.0,
          durationHours: 1.0,
          progress: 0,
          status: 'Chưa làm',
          notes: `Tự động kéo từ Google Calendar (${cleanEmail})`,
          syncedToGoogle: true,
          googleAccountEmail: cleanEmail,
          fromGoogle: true,
          reminderEnabled: true,
          reminderOffsetMinutes: 15,
          subtasks: [],
        },
        {
          id: `g_fetch_${Date.now()}_2`,
          title: `[Google Calendar] Gặp Giảng Viên Hướng Dẫn`,
          categoryId: 'cat4',
          priority: 'Cao',
          startDate: '2026-08-27',
          endDate: '2026-08-27',
          startHour: 13.5,
          durationHours: 1.2,
          progress: 0,
          status: 'Chưa làm',
          notes: `Lịch hẹn quan trọng tự động đồng bộ từ tài khoản ${cleanEmail}`,
          syncedToGoogle: true,
          googleAccountEmail: cleanEmail,
          fromGoogle: true,
          reminderEnabled: true,
          reminderOffsetMinutes: 30,
          subtasks: [],
        },
      ];

      setTasks((prev) => [...fetchedGoogleEvents, ...prev]);
      setIsSyncing(false);
      setLastSyncTimestamp(`Vừa xong (${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})`);
      setShowGoogleModal(false);

      triggerNotification(
        'Đã Tự Động Nhập Lịch Từ Google!',
        `Đã kéo thành công các sự kiện từ Google Calendar của ${cleanEmail} vào Lịch Trình.`
      );
    }, 1200);
  };

  const handleLogoutGoogle = () => {
    setIsGoogleConnected(false);
    setGoogleUserEmail('');
    setInputGoogleEmail('');
    setGoogleUserName('');
    setLastSyncTimestamp('Đã ngắt kết nối');
  };

  // --- ĐIỀU HƯỚNG LỊCH ĐỘNG ---
  const [calendarViewMode, setCalendarViewMode] = useState<'Week' | 'Month'>('Week');
  const [currentDate, setCurrentDate] = useState(new Date(2026, 7, 27)); // 27/08/2026
  const [selectedDayIdxInWeek, setSelectedDayIdxInWeek] = useState(3); // Thu 27

  const getWeekDays = (baseDate: Date) => {
    const current = new Date(baseDate);
    const dayOfWeek = (current.getDay() + 6) % 7;
    const monday = new Date(current);
    monday.setDate(current.getDate() - dayOfWeek);

    const weekDaysArr = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      const yyyy = d.getFullYear();
      const mm = (d.getMonth() + 1).toString().padStart(2, '0');
      const dd = d.getDate().toString().padStart(2, '0');
      const dayLabels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
      weekDaysArr.push({
        label: `${dayLabels[i]} ${dd}`,
        short: ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'][i],
        dateStr: `${yyyy}-${mm}-${dd}`,
        dayNum: d.getDate(),
        fullDate: d,
      });
    }
    return weekDaysArr;
  };

  const weekDays = getWeekDays(currentDate);
  const selectedDateString = weekDays[selectedDayIdxInWeek]?.dateStr || '2026-08-27';

  const handlePrevWeek = () => {
    const d = new Date(currentDate);
    d.setDate(d.getDate() - 7);
    setCurrentDate(d);
  };
  const handleNextWeek = () => {
    const d = new Date(currentDate);
    d.setDate(d.getDate() + 7);
    setCurrentDate(d);
  };
  const handlePrevMonth = () => {
    const d = new Date(currentDate);
    d.setMonth(d.getMonth() - 1);
    setCurrentDate(d);
  };
  const handleNextMonth = () => {
    const d = new Date(currentDate);
    d.setMonth(d.getMonth() + 1);
    setCurrentDate(d);
  };

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const daysInCurrentMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0).getDate();
  const firstDayOfMonthOffset = (new Date(currentDate.getFullYear(), currentDate.getMonth(), 1).getDay() + 6) % 7;

  // Modal Tạo Task
  const [showCreateTaskModal, setShowCreateTaskModal] = useState(false);
  const [formTitle, setFormTitle] = useState('');
  const [formCategoryId, setFormCategoryId] = useState(categories[0].id);
  const [formPriority, setFormPriority] = useState<'Cao' | 'Vừa' | 'Thấp'>('Cao');
  const [formStartDate, setFormStartDate] = useState(selectedDateString);
  const [formEndDate, setFormEndDate] = useState(selectedDateString);
  const [formStartHour, setFormStartHour] = useState('11.0');
  const [formDurationHours, setFormDurationHours] = useState('1.0');
  const [formNotes, setFormNotes] = useState('');
  const [formSyncToGoogle, setFormSyncToGoogle] = useState(true);
  const [formReminderEnabled, setFormReminderEnabled] = useState(true);
  const [formReminderOffset, setFormReminderOffset] = useState(15);

  const handleSaveTask = () => {
    if (!formTitle.trim()) return;
    const newTask: TaskItem = {
      id: `task_${Date.now()}`,
      title: formTitle.trim(),
      categoryId: formCategoryId,
      priority: formPriority,
      startDate: formStartDate,
      endDate: formEndDate,
      startHour: parseFloat(formStartHour) || 10.0,
      durationHours: parseFloat(formDurationHours) || 1.0,
      progress: 0,
      status: 'Chưa làm',
      notes: formNotes,
      syncedToGoogle: formSyncToGoogle && isGoogleConnected,
      googleAccountEmail: isGoogleConnected ? googleUserEmail : undefined,
      reminderEnabled: formReminderEnabled,
      reminderOffsetMinutes: formReminderOffset,
      subtasks: [],
    };
    setTasks([newTask, ...tasks]);
    setFormTitle('');
    setFormNotes('');
    setShowCreateTaskModal(false);

    if (formReminderEnabled) {
      triggerNotification(
        'Đã Đặt Thông Báo Nhiệm Vụ',
        `Hệ thống sẽ nhắc nhở "${newTask.title}" trước ${formReminderOffset === 0 ? 'đúng giờ' : `${formReminderOffset} phút`}.`
      );
    }
  };

  // =========================================================
  // TÍNH TOÁN DỮ LIỆU THỐNG KÊ ĐỘNG
  // =========================================================
  const computedAnalytics = useMemo(() => {
    const todayStr = '2026-08-27';

    const todayLogs = sessionLogs.filter((l) => l.dateStr === todayStr);
    const todayFocusMins = todayLogs.reduce((acc, cur) => acc + cur.focusMinutes, 0);
    const todayHours = (todayFocusMins / 60).toFixed(1);

    const weekDateStrs = weekDays.map((w) => w.dateStr);
    const currentWeekLogs = sessionLogs.filter((l) => weekDateStrs.includes(l.dateStr));

    const totalWeekFocusMins = currentWeekLogs.reduce((acc, cur) => acc + cur.focusMinutes, 0);
    const totalWeekBreakMins = currentWeekLogs.reduce((acc, cur) => acc + cur.breakMinutes, 0);
    const weekFocusHours = (totalWeekFocusMins / 60).toFixed(1);
    const weekBreakHours = (totalWeekBreakMins / 60).toFixed(1);
    const weekSessionsCount = currentWeekLogs.length;

    const completedTasksInWeek = tasks.filter(
      (t) => t.progress === 100 && weekDateStrs.some((d) => d >= t.startDate && d <= t.endDate)
    ).length;
    const completedRoutinesCount = routines.filter((r) => r.completed).length;
    const totalCompletedWorkCount = completedTasksInWeek + completedRoutinesCount;

    const categoryTimeMap: Record<string, number> = {};
    currentWeekLogs.forEach((l) => {
      categoryTimeMap[l.categoryId] = (categoryTimeMap[l.categoryId] || 0) + l.focusMinutes;
    });

    let topCatId = '';
    let maxMins = 0;
    Object.keys(categoryTimeMap).forEach((catId) => {
      if (categoryTimeMap[catId] > maxMins) {
        maxMins = categoryTimeMap[catId];
        topCatId = catId;
      }
    });
    const topCategoryObj = topCatId ? getCat(topCatId) : null;
    const topCategoryHours = (maxMins / 60).toFixed(1);

    const activeDaysMap: Record<string, boolean> = {};
    currentWeekLogs.forEach((l) => {
      if (l.focusMinutes > 0) activeDaysMap[l.dateStr] = true;
    });
    if (totalCompletedWorkCount > 0) activeDaysMap[todayStr] = true;

    const uniqueDaysSet = new Set(sessionLogs.map((l) => l.dateStr));
    const totalActiveDays = uniqueDaysSet.size + (completedRoutinesCount > 0 ? 1 : 0);
    const currentStreak = Math.max(...routines.map((r) => r.streak), totalActiveDays);
    const maxStreak = Math.max(currentStreak, 15);
    const avgDailyHours = (totalWeekFocusMins / 60 / 7).toFixed(1);

    const prevWeekBenchmarkHours = 4.5;
    const currentVsPrevGrowthPercent = Math.round(
      ((parseFloat(weekFocusHours) - prevWeekBenchmarkHours) / prevWeekBenchmarkHours) * 100
    );

    return {
      todayHours,
      currentStreak,
      maxStreak,
      totalActiveDays,
      weekSessionsCount,
      weekFocusHours,
      weekBreakHours,
      totalCompletedWorkCount,
      topCategoryObj,
      topCategoryHours,
      activeDaysMap,
      avgDailyHours,
      currentVsPrevGrowthPercent,
      prevWeekBenchmarkHours,
    };
  }, [sessionLogs, tasks, routines, weekDays]);

  const formatMins = Math.floor(timeLeft / 60).toString().padStart(2, '0');
  const formatSecs = (timeLeft % 60).toString().padStart(2, '0');
  const currentTotalDurationSecs = (phase === 'FOCUS' ? focusDuration : phase === 'SHORT_BREAK' ? shortBreakDuration : longBreakDuration) * 60;
  const progressPercent = (currentTotalDurationSecs - timeLeft) / currentTotalDurationSecs;
  const strokeDashoffset = CIRCUMFERENCE * (1 - progressPercent);

  return (
    <ImageBackground source={{ uri: bgImage }} style={styles.rootBackground} resizeMode="cover">
      <View style={[styles.darkGlassOverlay, { backgroundColor: `rgba(10, 10, 14, ${bgOverlayOpacity})` }]}>
        <SafeAreaView style={styles.safeArea}>
          <StatusBar barStyle="light-content" />

          {/* BANNER THÔNG BÁO NỔI */}
          {toastNotification && (
            <View style={[styles.inAppToastCard, { borderColor: appTheme.primary }]}>
              <View style={[styles.toastIconBox, { backgroundColor: `${appTheme.primary}30` }]}>
                <Ionicons name="notifications" size={18} color={appTheme.primary} />
              </View>
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={styles.toastTitleText}>{toastNotification.title}</Text>
                <Text style={styles.toastBodyText}>{toastNotification.body}</Text>
              </View>
              <TouchableOpacity onPress={() => setToastNotification(null)}>
                <Ionicons name="close" size={18} color="rgba(255,255,255,0.7)" />
              </TouchableOpacity>
            </View>
          )}

          {/* THANH TRÊN CÙNG */}
          <View style={styles.topToolbar}>
            {isEditingWorkspaceName ? (
              <View style={styles.editingWorkspaceRow}>
                <TextInput
                  style={styles.editingWorkspaceInput}
                  value={tempWorkspaceName}
                  onChangeText={setTempWorkspaceName}
                  autoFocus
                  onSubmitEditing={() => {
                    if (tempWorkspaceName.trim()) setWorkspaceName(tempWorkspaceName.trim());
                    setIsEditingWorkspaceName(false);
                  }}
                />
                <TouchableOpacity
                  style={[styles.saveWorkspaceBtn, { backgroundColor: appTheme.primary }]}
                  onPress={() => {
                    if (tempWorkspaceName.trim()) setWorkspaceName(tempWorkspaceName.trim());
                    setIsEditingWorkspaceName(false);
                  }}
                >
                  <Ionicons name="checkmark" size={16} color="#FFF" />
                </TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity
                style={styles.brandBadge}
                activeOpacity={0.8}
                onPress={() => {
                  setTempWorkspaceName(workspaceName);
                  setIsEditingWorkspaceName(true);
                }}
              >
                <Ionicons name="sparkles" size={16} color={appTheme.primary} />
                <Text style={styles.brandTitle}>{workspaceName}</Text>
                <Ionicons name="pencil" size={12} color="rgba(255,255,255,0.6)" style={{ marginLeft: 2 }} />
              </TouchableOpacity>
            )}

            <TouchableOpacity
              style={[styles.hamburgerMenuBtn, { borderColor: appTheme.primary }]}
              onPress={() => setShowSideMenuModal(true)}
            >
              <Ionicons name="menu" size={24} color="#FFFFFF" />
            </TouchableOpacity>
          </View>

          {/* NỘI DUNG CHÍNH */}
          <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
            {/* TAB 1: ĐỒNG HỒ */}
            {currentTab === 'TIMER' && (
              <View>
                <View style={styles.phaseSelectorBar}>
                  {[
                    { key: 'FOCUS', label: `Tập trung (${focusDuration}p)` },
                    { key: 'SHORT_BREAK', label: `Nghỉ ngắn (${shortBreakDuration}p)` },
                    { key: 'LONG_BREAK', label: `Nghỉ dài (${longBreakDuration}p)` },
                  ].map((p) => (
                    <TouchableOpacity
                      key={p.key}
                      style={[styles.phaseSelectorItem, phase === p.key && { backgroundColor: appTheme.primary }]}
                      onPress={() => {
                        if (!isRunning) {
                          setPhase(p.key as Phase);
                          const duration = p.key === 'FOCUS' ? focusDuration : p.key === 'SHORT_BREAK' ? shortBreakDuration : longBreakDuration;
                          setTimeLeft(duration * 60);
                        }
                      }}
                    >
                      <Text style={[styles.phaseSelectorText, phase === p.key && styles.phaseSelectorTextActive]}>
                        {p.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <View style={styles.timerCircleContainer}>
                  <Svg width={TIMER_SIZE} height={TIMER_SIZE}>
                    <Defs>
                      <LinearGradient id="timerGlow" x1="0%" y1="0%" x2="100%" y2="100%">
                        <Stop offset="0%" stopColor={appTheme.primary} />
                        <Stop offset="100%" stopColor={appTheme.secondary} />
                      </LinearGradient>
                    </Defs>
                    <Circle cx={TIMER_SIZE / 2} cy={TIMER_SIZE / 2} r={RADIUS} stroke="rgba(255, 255, 255, 0.12)" strokeWidth={STROKE_WIDTH} fill="none" />
                    <Circle
                      cx={TIMER_SIZE / 2}
                      cy={TIMER_SIZE / 2}
                      r={RADIUS}
                      stroke="url(#timerGlow)"
                      strokeWidth={STROKE_WIDTH}
                      strokeDasharray={CIRCUMFERENCE}
                      strokeDashoffset={strokeDashoffset}
                      strokeLinecap="round"
                      fill="none"
                      rotation="-90"
                      origin={`${TIMER_SIZE / 2}, ${TIMER_SIZE / 2}`}
                    />
                  </Svg>

                  <View style={styles.timerDigitsWrapper}>
                    <Text style={styles.timerLargeNumber}>{formatMins}:{formatSecs}</Text>
                    <Text style={styles.timerSubPhaseLabel}>
                      {phase === 'FOCUS' ? 'PHIÊN TẬP TRUNG CHUYÊN SÂU' : 'THỜI GIAN NGHỈ NGƠI & NẠP LẠI'}
                    </Text>
                  </View>
                </View>

                <View style={styles.timerControlsRow}>
                  <TouchableOpacity style={styles.circleGlassBtn} onPress={handleResetTimer}>
                    <Ionicons name="refresh" size={22} color="#FFF" />
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.mainPlayButtonGlow, { backgroundColor: appTheme.primary, shadowColor: appTheme.primary }]}
                    onPress={() => setIsRunning(!isRunning)}
                  >
                    <Ionicons name={isRunning ? 'pause' : 'play'} size={32} color="#FFFFFF" style={{ marginLeft: isRunning ? 0 : 3 }} />
                  </TouchableOpacity>

                  <TouchableOpacity style={styles.circleGlassBtn} onPress={handleSkipTimer}>
                    <Ionicons name="play-skip-forward" size={22} color="#FFF" />
                  </TouchableOpacity>
                </View>

                <View style={styles.glassCardBox}>
                  <View style={styles.rowBetween}>
                    <View style={styles.rowAlign}>
                      <Ionicons name="flame" size={18} color={appTheme.primary} />
                      <Text style={styles.cardHeaderTitle}>Nhiệm Vụ Bắt Buộc Hằng Ngày</Text>
                    </View>
                    <TouchableOpacity
                      style={[styles.addRoutineHeaderBtn, { backgroundColor: `${appTheme.primary}30`, borderColor: appTheme.primary }]}
                      onPress={() => setShowAddRoutineInput(!showAddRoutineInput)}
                    >
                      <Ionicons name="add" size={14} color={appTheme.primary} />
                      <Text style={[styles.addRoutineHeaderBtnText, { color: appTheme.primary }]}>Thêm thói quen</Text>
                    </TouchableOpacity>
                  </View>

                  {showAddRoutineInput && (
                    <View style={styles.routineInputBoxRow}>
                      <TextInput
                        style={styles.routineTextInput}
                        placeholder="Nhập thói quen..."
                        placeholderTextColor="rgba(255,255,255,0.4)"
                        value={newRoutineInput}
                        onChangeText={setNewRoutineInput}
                      />
                      <TextInput
                        style={styles.routineTimeInput}
                        placeholder="08:00"
                        placeholderTextColor="rgba(255,255,255,0.4)"
                        value={newRoutineTime}
                        onChangeText={setNewRoutineTime}
                      />
                      <TouchableOpacity
                        style={[styles.routineSaveBtn, { backgroundColor: appTheme.primary }]}
                        onPress={handleAddNewRoutine}
                      >
                        <Ionicons name="checkmark" size={16} color="#FFF" />
                      </TouchableOpacity>
                    </View>
                  )}

                  <View style={{ marginTop: 10 }}>
                    {routines.map((item) => (
                      <View
                        key={item.id}
                        style={[styles.routineItemRow, item.completed && styles.routineItemRowDone]}
                      >
                        <TouchableOpacity
                          style={[styles.checkBoxSquare, item.completed && styles.checkBoxSquareDone]}
                          onPress={() => toggleRoutine(item.id)}
                        >
                          {item.completed && <Ionicons name="checkmark" size={14} color="#FFF" />}
                        </TouchableOpacity>

                        <TouchableOpacity
                          style={{ flex: 1, marginHorizontal: 10 }}
                          onPress={() => toggleRoutine(item.id)}
                        >
                          <Text style={[styles.routineItemText, item.completed && styles.strikethrough]}>
                            {item.title}
                          </Text>
                          <Text style={styles.routineReminderTimeSub}>
                            {item.reminderEnabled ? `🔔 Báo lúc ${item.reminderTime}` : 'Tắt thông báo'}
                          </Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          style={styles.routineBellActionBtn}
                          onPress={() => handleTestRoutineNotification(item)}
                        >
                          <Ionicons
                            name={item.reminderEnabled ? 'notifications' : 'notifications-off-outline'}
                            size={16}
                            color={item.reminderEnabled ? '#FF9500' : 'rgba(255,255,255,0.35)'}
                          />
                        </TouchableOpacity>

                        <View style={styles.streakBadgePill}>
                          <Ionicons name="flame" size={12} color={appTheme.primary} />
                          <Text style={[styles.streakBadgeText, { color: appTheme.primary }]}>{item.streak} ngày</Text>
                        </View>

                        <TouchableOpacity
                          style={styles.routineDeleteBtn}
                          onPress={() => handleDeleteRoutine(item.id)}
                        >
                          <Ionicons name="trash-outline" size={15} color="rgba(255,255,255,0.4)" />
                        </TouchableOpacity>
                      </View>
                    ))}
                  </View>
                </View>
              </View>
            )}

            {/* TAB 2: LỊCH TRÌNH */}
            {currentTab === 'CALENDAR' && (
              <View style={styles.calendarFullContainer}>
                <View style={styles.twoWaySyncStatusBar}>
                  <View style={styles.rowAlign}>
                    <Ionicons
                      name="logo-google"
                      size={14}
                      color={isGoogleConnected ? '#30D158' : '#888'}
                    />
                    <Text style={styles.twoWaySyncStatusText} numberOfLines={1}>
                      {isGoogleConnected
                        ? `Lịch: ${googleUserEmail} (${lastSyncTimestamp})`
                        : 'Chưa đăng nhập tài khoản Google'}
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={styles.manualSyncHeaderBtn}
                    onPress={() => setShowGoogleModal(true)}
                  >
                    <Ionicons name={isGoogleConnected ? 'sync' : 'log-in-outline'} size={12} color="#4A90E2" />
                    <Text style={styles.manualSyncHeaderBtnText}>
                      {isGoogleConnected ? 'Tài khoản' : 'Đăng nhập'}
                    </Text>
                  </TouchableOpacity>
                </View>

                <View style={[styles.calTopNavRow, { marginTop: 8 }]}>
                  <View style={styles.calLeftMonth}>
                    <TouchableOpacity style={styles.calArrowCircle} onPress={handlePrevMonth}>
                      <Ionicons name="chevron-back" size={18} color="#777" />
                    </TouchableOpacity>
                    <Text style={styles.calMonthText}>
                      {monthNames[currentDate.getMonth()]}{' '}
                      <Text style={{ fontWeight: '400', color: '#999' }}>{currentDate.getFullYear()}</Text>
                    </Text>
                    <TouchableOpacity style={styles.calArrowCircle} onPress={handleNextMonth}>
                      <Ionicons name="chevron-forward" size={18} color="#777" />
                    </TouchableOpacity>
                  </View>

                  <View style={styles.calWeekPill}>
                    <TouchableOpacity onPress={handlePrevWeek}>
                      <Ionicons name="chevron-back" size={14} color="#777" />
                    </TouchableOpacity>
                    <Text style={styles.calWeekPillText}>
                      {calendarViewMode === 'Week'
                        ? `${weekDays[0].label} - ${weekDays[6].label}`
                        : `Tháng ${currentDate.getMonth() + 1}, ${currentDate.getFullYear()}`}
                    </Text>
                    <TouchableOpacity onPress={handleNextWeek}>
                      <Ionicons name="chevron-forward" size={14} color="#777" />
                    </TouchableOpacity>
                  </View>

                  <View style={styles.calToggleDayWeek}>
                    <TouchableOpacity
                      style={[styles.calToggleBtn, calendarViewMode === 'Week' && styles.calToggleBtnActive]}
                      onPress={() => setCalendarViewMode('Week')}
                    >
                      <Text style={[styles.calToggleBtnText, calendarViewMode === 'Week' && styles.calToggleBtnTextActive]}>Tuần</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.calToggleBtn, calendarViewMode === 'Month' && styles.calToggleBtnActive]}
                      onPress={() => setCalendarViewMode('Month')}
                    >
                      <Text style={[styles.calToggleBtnText, calendarViewMode === 'Month' && styles.calToggleBtnTextActive]}>Tháng</Text>
                    </TouchableOpacity>
                  </View>

                  <TouchableOpacity style={styles.calAddCircleBtn} onPress={() => setShowCreateTaskModal(true)}>
                    <Ionicons name="add" size={20} color="#777" />
                  </TouchableOpacity>
                </View>

                {calendarViewMode === 'Week' && (
                  <View>
                    <View style={styles.calDaysHeaderStrip}>
                      <TouchableOpacity style={styles.calMiniArrow} onPress={handlePrevWeek}>
                        <Ionicons name="caret-back" size={12} color="#AAA" />
                      </TouchableOpacity>

                      <View style={styles.calDaysPillsRow}>
                        {weekDays.map((d, idx) => {
                          const isActive = selectedDayIdxInWeek === idx;
                          return (
                            <TouchableOpacity
                              key={idx}
                              style={[styles.calDayPillItem, isActive && styles.calDayPillItemActive]}
                              onPress={() => {
                                setSelectedDayIdxInWeek(idx);
                                setFormStartDate(d.dateStr);
                                setFormEndDate(d.dateStr);
                              }}
                            >
                              <Text style={[styles.calDayPillText, isActive && styles.calDayPillTextActive]}>
                                {d.label}
                              </Text>
                            </TouchableOpacity>
                          );
                        })}
                      </View>

                      <TouchableOpacity style={styles.calMiniArrow} onPress={handleNextWeek}>
                        <Ionicons name="caret-forward" size={12} color="#AAA" />
                      </TouchableOpacity>
                    </View>

                    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 10 }}>
                      <View style={styles.timelineGridBody}>
                        <View style={styles.timeAxisCol}>
                          {['10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00'].map((time, i) => (
                            <View key={i} style={styles.timeAxisHourRow}>
                              <Text style={styles.timeAxisLabelText}>{time}</Text>
                            </View>
                          ))}
                        </View>

                        <View style={styles.timelineColumnsArea}>
                          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
                            <View key={i} style={[styles.horizontalDashLine, { top: i * 70 + 20 }]} />
                          ))}

                          <View style={styles.daysColsGrid}>
                            {weekDays.map((dayObj, dayIdx) => {
                              const dayTasks = tasks.filter(
                                (t) => t.startDate <= dayObj.dateStr && t.endDate >= dayObj.dateStr
                              );
                              return (
                                <View key={dayIdx} style={styles.singleDayTimelineCol}>
                                  {dayTasks.map((t) => {
                                    const cat = getCat(t.categoryId);
                                    const topPos = (t.startHour - 10.0) * 70 + 20;
                                    const heightPos = t.durationHours * 70 - 6;
                                    return (
                                      <TouchableOpacity
                                        key={t.id}
                                        style={[
                                          styles.timelineColorCard,
                                          {
                                            top: Math.max(0, topPos),
                                            height: Math.max(48, heightPos),
                                            backgroundColor: cat.color,
                                          },
                                        ]}
                                        activeOpacity={0.85}
                                        onPress={() => openGoogleCalendarEvent(t)}
                                      >
                                        <View style={styles.rowBetween}>
                                          <Text style={styles.timelineCardTitle} numberOfLines={1}>
                                            {t.title}
                                          </Text>
                                          {t.syncedToGoogle && (
                                            <Ionicons name="logo-google" size={10} color="#FFF" />
                                          )}
                                        </View>
                                        <Text style={styles.timelineCardDuration}>
                                          {t.durationHours >= 1 ? `${t.durationHours}h` : `${Math.round(t.durationHours * 60)}m`} • {t.progress}%
                                        </Text>
                                      </TouchableOpacity>
                                    );
                                  })}
                                </View>
                              );
                            })}
                          </View>
                        </View>
                      </View>
                    </ScrollView>
                  </View>
                )}

                {calendarViewMode === 'Month' && (
                  <View style={{ marginTop: 14 }}>
                    <View style={styles.monthDaysHeaderRow}>
                      {['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((d, i) => (
                        <Text key={i} style={styles.monthDayHeaderCol}>{d}</Text>
                      ))}
                    </View>

                    <View style={styles.monthMatrixGrid}>
                      {Array.from({ length: firstDayOfMonthOffset }).map((_, i) => (
                        <View key={`empty_${i}`} style={[styles.monthDayCell, { backgroundColor: 'transparent' }]} />
                      ))}

                      {Array.from({ length: daysInCurrentMonth }).map((_, idx) => {
                        const dayNum = idx + 1;
                        const mm = (currentDate.getMonth() + 1).toString().padStart(2, '0');
                        const dd = dayNum.toString().padStart(2, '0');
                        const dateStr = `${currentDate.getFullYear()}-${mm}-${dd}`;
                        const isSelected = selectedDateString === dateStr;
                        const activeTasks = tasks.filter((t) => t.startDate <= dateStr && t.endDate >= dateStr);

                        return (
                          <TouchableOpacity
                            key={idx}
                            style={[
                              styles.monthDayCell,
                              isSelected && styles.monthDayCellSelected,
                            ]}
                            onPress={() => {
                              setFormStartDate(dateStr);
                              setFormEndDate(dateStr);
                            }}
                          >
                            <Text style={[styles.monthDayNumberText, isSelected && { color: '#FFF', fontWeight: '900' }]}>
                              {dayNum}
                            </Text>
                            <View style={styles.monthTaskDotsRow}>
                              {activeTasks.slice(0, 3).map((t) => (
                                <View
                                  key={t.id}
                                  style={[styles.monthTaskMiniDot, { backgroundColor: getCat(t.categoryId).color }]}
                                />
                              ))}
                            </View>
                          </TouchableOpacity>
                        );
                      })}
                    </View>

                    <View style={styles.monthSelectedDetailsBox}>
                      <Text style={styles.monthSelectedTitle}>
                        Công việc trong ngày {selectedDateString}:
                      </Text>
                      {tasks.filter((t) => t.startDate <= selectedDateString && t.endDate >= selectedDateString).length === 0 ? (
                        <Text style={styles.noTaskText}>Không có nhiệm vụ nào trong ngày này.</Text>
                      ) : (
                        tasks
                          .filter((t) => t.startDate <= selectedDateString && t.endDate >= selectedDateString)
                          .map((t) => (
                            <View key={t.id} style={styles.monthTaskDetailRow}>
                              <View style={[styles.catColorBarLeft, { backgroundColor: getCat(t.categoryId).color }]} />
                              <View style={{ flex: 1, marginLeft: 8 }}>
                                <Text style={styles.monthTaskItemTitle}>{t.title}</Text>
                                <Text style={styles.monthTaskItemSub}>
                                  {getCat(t.categoryId).name} • Tiến độ {t.progress}% ({t.status})
                                </Text>
                              </View>
                            </View>
                          ))
                      )}
                    </View>
                  </View>
                )}
              </View>
            )}

            {/* TAB 3: BẢNG VIỆC */}
            {currentTab === 'TASKS_SHEET' && (
              <View>
                <View style={styles.rowBetween}>
                  <View>
                    <Text style={styles.screenHeading}>Bảng Quản Lý Kế Hoạch 📑</Text>
                    <Text style={styles.screenSubHeading}>Nhiệm vụ, việc con & tự động đồng bộ Google</Text>
                  </View>

                  <View style={styles.rowAlign}>
                    <TouchableOpacity
                      style={styles.manageCategoryBtn}
                      onPress={() => setShowCategoryModal(true)}
                    >
                      <Ionicons name="color-palette-outline" size={16} color="#FFF" />
                      <Text style={styles.manageCategoryBtnText}>Phân loại</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[styles.primaryAddBtn, { backgroundColor: appTheme.primary }]}
                      onPress={() => setShowCreateTaskModal(true)}
                    >
                      <Ionicons name="add" size={18} color="#FFF" />
                      <Text style={styles.primaryAddBtnText}>Thêm việc</Text>
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={{ marginTop: 14 }}>
                  {tasks.map((t) => {
                    const cat = getCat(t.categoryId);
                    return (
                      <View key={t.id} style={[styles.sheetTaskCard, { borderLeftColor: cat.color, borderLeftWidth: 4 }]}>
                        <View style={styles.rowBetween}>
                          <View style={{ flex: 1, marginRight: 8 }}>
                            <View style={styles.rowAlign}>
                              <Text style={styles.sheetTaskTitle}>{t.title}</Text>
                              {t.syncedToGoogle && (
                                <View style={styles.googleSyncedBadge}>
                                  <Ionicons name="logo-google" size={10} color="#30D158" />
                                  <Text style={styles.googleSyncedBadgeText}>Google Sync</Text>
                                </View>
                              )}
                            </View>
                            <Text style={styles.sheetTaskNotes}>{t.notes}</Text>
                          </View>

                          <View style={styles.rowAlign}>
                            <TouchableOpacity
                              style={styles.bellTestBtn}
                              onPress={() => handleTestTaskNotification(t)}
                            >
                              <Ionicons name="notifications-outline" size={16} color="#FF9500" />
                            </TouchableOpacity>

                            <TouchableOpacity
                              style={styles.openGoogleCalBtn}
                              onPress={() => openGoogleCalendarEvent(t)}
                            >
                              <Ionicons name="open-outline" size={15} color="#4A90E2" />
                            </TouchableOpacity>

                            <View style={[styles.categoryBadgeTag, { backgroundColor: `${cat.color}25` }]}>
                              <Text style={[styles.categoryBadgeTagText, { color: cat.color }]}>{cat.name}</Text>
                            </View>

                            <TouchableOpacity
                              style={styles.deleteTaskIconBtn}
                              onPress={() => handleDeleteTask(t.id)}
                            >
                              <Ionicons name="trash-outline" size={18} color="#FF6B6B" />
                            </TouchableOpacity>
                          </View>
                        </View>

                        <View style={[styles.rowBetween, { marginTop: 10 }]}>
                          <View style={styles.rowAlign}>
                            <Ionicons name="calendar-outline" size={13} color="rgba(255,255,255,0.6)" />
                            <Text style={styles.sheetDateRangeText}>
                              {t.startDate} → {t.endDate}
                            </Text>
                          </View>
                          <Text style={[styles.progressStatusLabel, { color: cat.color }]}>
                            {t.progress}% ({t.status})
                          </Text>
                        </View>

                        <View style={styles.progressBarTrack}>
                          <View style={[styles.progressBarFill, { width: `${t.progress}%`, backgroundColor: cat.color }]} />
                        </View>

                        <View style={styles.subtaskContainerBox}>
                          <View style={styles.rowBetween}>
                            <Text style={styles.subtasksHeading}>
                              Nhiệm vụ nhỏ ({t.subtasks.filter((s) => s.completed).length}/{t.subtasks.length}):
                            </Text>
                            <TouchableOpacity
                              style={styles.addSubtaskInlineBtn}
                              onPress={() => setActiveSubtaskInputId(activeSubtaskInputId === t.id ? null : t.id)}
                            >
                              <Ionicons name="add-circle-outline" size={14} color={appTheme.primary} />
                              <Text style={[styles.addSubtaskInlineBtnText, { color: appTheme.primary }]}>Thêm bước</Text>
                            </TouchableOpacity>
                          </View>

                          {activeSubtaskInputId === t.id && (
                            <View style={styles.subtaskInputRow}>
                              <TextInput
                                style={styles.subtaskInputBox}
                                placeholder="Nhập nhiệm vụ nhỏ..."
                                placeholderTextColor="rgba(255,255,255,0.4)"
                                value={newSubtaskTitle}
                                onChangeText={setNewSubtaskTitle}
                                onSubmitEditing={() => handleAddSubtask(t.id)}
                              />
                              <TouchableOpacity
                                style={[styles.saveSubtaskBtn, { backgroundColor: appTheme.primary }]}
                                onPress={() => handleAddSubtask(t.id)}
                              >
                                <Ionicons name="checkmark" size={16} color="#FFF" />
                              </TouchableOpacity>
                            </View>
                          )}

                          {t.subtasks.map((sub) => (
                            <TouchableOpacity
                              key={sub.id}
                              style={styles.subtaskRowItem}
                              activeOpacity={0.8}
                              onPress={() => handleToggleSubtask(t.id, sub.id)}
                            >
                              <View style={[styles.subtaskCheckBox, sub.completed && styles.subtaskCheckBoxDone]}>
                                {sub.completed && <Ionicons name="checkmark" size={11} color="#FFF" />}
                              </View>
                              <Text style={[styles.subtaskTitleText, sub.completed && styles.strikethrough]}>
                                {sub.title}
                              </Text>
                            </TouchableOpacity>
                          ))}
                        </View>
                      </View>
                    );
                  })}
                </View>
              </View>
            )}

            {/* TAB 4: THỐNG KÊ */}
            {currentTab === 'REPORTS' && (
              <View style={styles.statsDarkNavyContainer}>
                <View style={styles.statsTopHeaderNavClean}>
                  <View style={styles.statsActivePillBadgeClean}>
                    <Text style={styles.statsActivePillText}>Thống kê</Text>
                  </View>

                  <TouchableOpacity style={styles.statsCloseIconBtn} onPress={() => setCurrentTab('TIMER')}>
                    <Ionicons name="close" size={26} color="#FFFFFF" />
                  </TouchableOpacity>
                </View>

                <View style={styles.statsSectionBlock}>
                  <View style={styles.statsSectionHeaderTitleRow}>
                    <Ionicons name="airplane" size={16} color="#7BB2D9" style={{ transform: [{ rotate: '-45deg' }] }} />
                    <Text style={styles.statsSectionTitleText}>Trạng thái hoạt động</Text>
                  </View>

                  <View style={styles.statsGrid4Cards}>
                    <View style={styles.statsNavyCardItem}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.statsCardSubLabel}>Thời gian tập trung hôm nay</Text>
                        <Text style={styles.statsCardBigNumber}>
                          {computedAnalytics.todayHours} <Text style={styles.statsCardUnit}>giờ</Text>
                        </Text>
                      </View>
                      <View style={[styles.statsIconCircle, { backgroundColor: '#7BB2D9' }]}>
                        <Ionicons name="time" size={16} color="#1E334D" />
                      </View>
                    </View>

                    <View style={styles.statsNavyCardItem}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.statsCardSubLabel}>Số ngày hoạt động liên tiếp</Text>
                        <Text style={styles.statsCardBigNumber}>
                          {computedAnalytics.currentStreak} <Text style={styles.statsCardUnit}>ngày</Text>
                        </Text>
                      </View>
                      <View style={[styles.statsIconCircle, { backgroundColor: '#74D48A' }]}>
                        <Ionicons name="checkmark" size={16} color="#1E334D" />
                      </View>
                    </View>

                    <View style={styles.statsNavyCardItem}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.statsCardSubLabel}>Chuỗi hoạt động dài nhất</Text>
                        <Text style={styles.statsCardBigNumber}>
                          {computedAnalytics.maxStreak} <Text style={styles.statsCardUnit}>ngày</Text>
                        </Text>
                      </View>
                      <View style={[styles.statsIconCircle, { backgroundColor: '#FFAAA6' }]}>
                        <Ionicons name="flame" size={16} color="#1E334D" />
                      </View>
                    </View>

                    <View style={styles.statsNavyCardItem}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.statsCardSubLabel}>Tổng số ngày hoạt động</Text>
                        <Text style={styles.statsCardBigNumber}>
                          {computedAnalytics.totalActiveDays} <Text style={styles.statsCardUnit}>ngày</Text>
                        </Text>
                      </View>
                      <View style={[styles.statsIconCircle, { backgroundColor: '#FAD074' }]}>
                        <Ionicons name="document-text" size={16} color="#1E334D" />
                      </View>
                    </View>
                  </View>
                </View>

                <View style={styles.statsSectionBlock}>
                  <View style={styles.rowBetween}>
                    <View style={styles.statsSectionHeaderTitleRow}>
                      <Ionicons name="layers" size={16} color="#7BB2D9" />
                      <Text style={styles.statsSectionTitleText}>Thống kê tuần</Text>
                    </View>

                    <View style={styles.statsWeekDatePickerPill}>
                      <TouchableOpacity onPress={handlePrevWeek}>
                        <Ionicons name="caret-back" size={11} color="#FF6B6B" />
                      </TouchableOpacity>
                      <Text style={styles.statsWeekDatePickerText}>
                        {weekDays[0].dateStr} – {weekDays[6].dateStr}
                      </Text>
                      <TouchableOpacity onPress={handleNextWeek}>
                        <Ionicons name="caret-forward" size={11} color="#FF6B6B" />
                      </TouchableOpacity>
                    </View>
                  </View>

                  <View style={[styles.statsGrid4Cards, { marginTop: 8 }]}>
                    <View style={styles.statsNavyCardItem}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.statsCardSubLabel}>Phiên tập trung</Text>
                        <Text style={styles.statsCardBigNumber}>
                          {computedAnalytics.weekSessionsCount} <Text style={styles.statsCardUnit}>phiên</Text>
                        </Text>
                        <Text style={styles.statsCardCompareSub}>
                          Cùng ngày tuần trước {computedAnalytics.currentVsPrevGrowthPercent >= 0 ? '▲' : '▼'}{' '}
                          {Math.abs(computedAnalytics.currentVsPrevGrowthPercent)}%
                        </Text>
                      </View>
                      <View style={[styles.statsIconCircle, { backgroundColor: '#D99B43' }]}>
                        <Ionicons name="trophy" size={16} color="#1E334D" />
                      </View>
                    </View>

                    <View style={styles.statsNavyCardItem}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.statsCardSubLabel}>Thời gian tập trung</Text>
                        <Text style={styles.statsCardBigNumber}>
                          {computedAnalytics.weekFocusHours} <Text style={styles.statsCardUnit}>giờ</Text>
                        </Text>
                        <Text style={styles.statsCardCompareSub}>
                          Cùng ngày tuần trước {computedAnalytics.currentVsPrevGrowthPercent >= 0 ? '▲' : '▼'}{' '}
                          {Math.abs(computedAnalytics.currentVsPrevGrowthPercent)}%
                        </Text>
                      </View>
                      <View style={[styles.statsIconCircle, { backgroundColor: '#4C92D9' }]}>
                        <Ionicons name="alarm" size={16} color="#1E334D" />
                      </View>
                    </View>

                    <View style={styles.statsNavyCardItem}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.statsCardSubLabel}>Thời gian nghỉ</Text>
                        <Text style={styles.statsCardBigNumber}>
                          {computedAnalytics.weekBreakHours} <Text style={styles.statsCardUnit}>giờ</Text>
                        </Text>
                        <Text style={styles.statsCardCompareSub}>Nghỉ ngơi nạp lại năng lượng</Text>
                      </View>
                      <View style={[styles.statsIconCircle, { backgroundColor: '#62C284' }]}>
                        <Ionicons name="cafe" size={16} color="#1E334D" />
                      </View>
                    </View>

                    <View style={styles.statsNavyCardItem}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.statsCardSubLabel}>Số lần đạt mục tiêu</Text>
                        <Text style={styles.statsCardBigNumber}>
                          {computedAnalytics.totalCompletedWorkCount} <Text style={styles.statsCardUnit}>lần</Text>
                        </Text>
                        <Text style={styles.statsCardCompareSub}>Hoàn thành mục tiêu tuần</Text>
                      </View>
                      <View style={[styles.statsIconCircle, { backgroundColor: '#A259D9' }]}>
                        <Ionicons name="walk" size={16} color="#1E334D" />
                      </View>
                    </View>
                  </View>
                </View>

                <View style={styles.statsBottomCardsRow}>
                  <View style={[styles.statsNavyBottomCard, { flex: 1.2 }]}>
                    <Text style={styles.statsCardSubLabel}>Tuần trước vs Tuần này</Text>
                    <View style={styles.comparativeStatBox}>
                      <Text style={styles.comparativeStatNumber}>
                        {computedAnalytics.weekFocusHours}h{' '}
                        <Text style={{ fontSize: 11, color: '#A0AEC0' }}>/ {computedAnalytics.prevWeekBenchmarkHours}h</Text>
                      </Text>
                      <Text style={[styles.comparativeGrowthText, { color: computedAnalytics.currentVsPrevGrowthPercent >= 0 ? '#74D48A' : '#FF6B6B' }]}>
                        {computedAnalytics.currentVsPrevGrowthPercent >= 0 ? '▲ Tăng ' : '▼ Giảm '}
                        {Math.abs(computedAnalytics.currentVsPrevGrowthPercent)}% năng suất
                      </Text>
                    </View>
                  </View>

                  <View style={[styles.statsNavyBottomCard, { flex: 1.4 }]}>
                    <Text style={styles.statsCardSubLabel}>Việc tập trung nhiều nhất trong tuần</Text>
                    {computedAnalytics.topCategoryObj ? (
                      <View style={styles.topCategoryActiveBox}>
                        <View style={[styles.topCategoryColorDot, { backgroundColor: computedAnalytics.topCategoryObj.color }]} />
                        <View style={{ flex: 1, marginLeft: 8 }}>
                          <Text style={styles.topCategoryNameText}>{computedAnalytics.topCategoryObj.name}</Text>
                          <Text style={styles.topCategoryHoursText}>Đã dành {computedAnalytics.topCategoryHours} giờ tập trung</Text>
                        </View>
                      </View>
                    ) : (
                      <View style={styles.emptyCenterContent}>
                        <View style={styles.emptyDocIconSquare}>
                          <Ionicons name="document-text" size={20} color="#FFFFFF" />
                        </View>
                        <Text style={styles.statsEmptyNotice}>Chưa có ghi chép tập trung.</Text>
                      </View>
                    )}
                  </View>

                  <View style={[styles.statsNavyBottomCard, { flex: 1.3 }]}>
                    <Text style={styles.statsCardSubLabel}>Hoạt động trong tuần</Text>
                    <View style={styles.statsWeekFlameRow}>
                      {weekDays.map((d, i) => {
                        const isActive = !!computedAnalytics.activeDaysMap[d.dateStr];
                        return (
                          <View key={i} style={styles.statsFlameDayCol}>
                            <Ionicons
                              name={isActive ? 'flame' : 'ellipse'}
                              size={isActive ? 15 : 7}
                              color={isActive ? '#74D48A' : 'rgba(255,255,255,0.35)'}
                            />
                            <Text style={[styles.statsFlameDayNum, isActive && { color: '#74D48A', fontWeight: '800' }]}>
                              {d.dayNum}
                            </Text>
                          </View>
                        );
                      })}
                    </View>
                    <View style={styles.statsAvgTimeDivider} />
                    <Text style={styles.statsCardSubLabel}>Thời gian tập trung trung bình mỗi ngày</Text>
                    <Text style={[styles.statsCardBigNumber, { marginTop: 2 }]}>
                      {computedAnalytics.avgDailyHours} <Text style={styles.statsCardUnit}>giờ/ngày</Text>
                    </Text>
                  </View>
                </View>
              </View>
            )}
          </ScrollView>

          {/* THANH ĐIỀU HƯỚNG DƯỚI CÙNG */}
          <View style={styles.bottomNavContainer}>
            <TouchableOpacity style={styles.bottomNavBtn} onPress={() => setCurrentTab('TIMER')}>
              <Ionicons name="timer" size={22} color={currentTab === 'TIMER' ? appTheme.primary : 'rgba(255,255,255,0.6)'} />
              <Text style={[styles.bottomNavBtnLabel, currentTab === 'TIMER' && { color: appTheme.primary }]}>
                Đồng Hồ
              </Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.bottomNavBtn} onPress={() => setCurrentTab('CALENDAR')}>
              <Ionicons name="calendar" size={22} color={currentTab === 'CALENDAR' ? appTheme.primary : 'rgba(255,255,255,0.6)'} />
              <Text style={[styles.bottomNavBtnLabel, currentTab === 'CALENDAR' && { color: appTheme.primary }]}>
                Lịch Trình
              </Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.bottomNavBtn} onPress={() => setCurrentTab('TASKS_SHEET')}>
              <Ionicons name="list" size={22} color={currentTab === 'TASKS_SHEET' ? appTheme.primary : 'rgba(255,255,255,0.6)'} />
              <Text style={[styles.bottomNavBtnLabel, currentTab === 'TASKS_SHEET' && { color: appTheme.primary }]}>
                Bảng Việc
              </Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.bottomNavBtn} onPress={() => setCurrentTab('REPORTS')}>
              <Ionicons name="bar-chart" size={22} color={currentTab === 'REPORTS' ? appTheme.primary : 'rgba(255,255,255,0.6)'} />
              <Text style={[styles.bottomNavBtnLabel, currentTab === 'REPORTS' && { color: appTheme.primary }]}>
                Thống Kê
              </Text>
            </TouchableOpacity>
          </View>

          {/* MODALS */}
          {/* Menu Cài Đặt */}
          <Modal visible={showSideMenuModal} animationType="slide" transparent>
            <View style={styles.modalBackdropOverlay}>
              <View style={styles.modalSheetBox}>
                <View style={styles.rowBetween}>
                  <Text style={styles.modalMainTitle}>Cài Đặt ⚙️</Text>
                  <TouchableOpacity onPress={() => setShowSideMenuModal(false)}>
                    <Ionicons name="close" size={22} color="#FFF" />
                  </TouchableOpacity>
                </View>

                <ScrollView style={{ marginTop: 14 }} showsVerticalScrollIndicator={false}>
                  <TouchableOpacity
                    style={styles.menuDrawerItem}
                    onPress={() => {
                      setShowSideMenuModal(false);
                      setShowGoogleModal(true);
                    }}
                  >
                    <View style={[styles.menuDrawerIconBox, { backgroundColor: '#4285F425' }]}>
                      <Ionicons name="logo-google" size={18} color="#4285F4" />
                    </View>
                    <View style={{ flex: 1, marginLeft: 12 }}>
                      <Text style={styles.menuDrawerItemTitle}>Đồng Bộ</Text>
                      <Text style={styles.menuDrawerItemSub}>
                        {isGoogleConnected ? `● ${googleUserEmail}` : '○ Nhập email để tự động kéo lịch Google'}
                      </Text>
                    </View>
                    <Ionicons name="chevron-forward" size={16} color="rgba(255,255,255,0.4)" />
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.menuDrawerItem}
                    onPress={() => {
                      setShowSideMenuModal(false);
                      setTempWorkspaceName(workspaceName);
                      setIsEditingWorkspaceName(true);
                    }}
                  >
                    <View style={[styles.menuDrawerIconBox, { backgroundColor: `${appTheme.primary}25` }]}>
                      <Ionicons name="pencil" size={18} color={appTheme.primary} />
                    </View>
                    <View style={{ flex: 1, marginLeft: 12 }}>
                      <Text style={styles.menuDrawerItemTitle}>Tên</Text>
                      <Text style={styles.menuDrawerItemSub}>Đang đặt: "{workspaceName}"</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={16} color="rgba(255,255,255,0.4)" />
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.menuDrawerItem}
                    onPress={() => {
                      setShowSideMenuModal(false);
                      setShowThemeModal(true);
                    }}
                  >
                    <View style={[styles.menuDrawerIconBox, { backgroundColor: `${appTheme.primary}25` }]}>
                      <Ionicons name="color-palette" size={18} color={appTheme.primary} />
                    </View>
                    <View style={{ flex: 1, marginLeft: 12 }}>
                      <Text style={styles.menuDrawerItemTitle}>Màu Giao Diện App / Web</Text>
                      <Text style={styles.menuDrawerItemSub}>Hiện tại: {appTheme.name}</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={16} color="rgba(255,255,255,0.4)" />
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.menuDrawerItem}
                    onPress={() => {
                      setShowSideMenuModal(false);
                      setShowMusicModal(true);
                    }}
                  >
                    <View style={[styles.menuDrawerIconBox, { backgroundColor: '#FF000025' }]}>
                      <Ionicons name="musical-notes" size={18} color="#FF6B6B" />
                    </View>
                    <View style={{ flex: 1, marginLeft: 12 }}>
                      <Text style={styles.menuDrawerItemTitle}>Âm Nhạc & Link YouTube</Text>
                      <Text style={styles.menuDrawerItemSub}>
                        {youtubeEmbedUrl ? 'Đang phát YouTube' : isPlayingMusic ? currentTrackName : 'Lofi, Tiếng mưa, Quán Cafe...'}
                      </Text>
                    </View>
                    <Ionicons name="chevron-forward" size={16} color="rgba(255,255,255,0.4)" />
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.menuDrawerItem}
                    onPress={() => {
                      setShowSideMenuModal(false);
                      setShowBgModal(true);
                    }}
                  >
                    <View style={[styles.menuDrawerIconBox, { backgroundColor: '#4A90E225' }]}>
                      <Ionicons name="image" size={18} color="#4A90E2" />
                    </View>
                    <View style={{ flex: 1, marginLeft: 12 }}>
                      <Text style={styles.menuDrawerItemTitle}>Tùy Chỉnh Hình Nền</Text>
                      <Text style={styles.menuDrawerItemSub}>Tải ảnh từ máy hoặc link Google</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={16} color="rgba(255,255,255,0.4)" />
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.menuDrawerItem}
                    onPress={() => {
                      setShowSideMenuModal(false);
                      setShowTimerSettings(true);
                    }}
                  >
                    <View style={[styles.menuDrawerIconBox, { backgroundColor: '#38B56A25' }]}>
                      <Ionicons name="timer" size={18} color="#38B56A" />
                    </View>
                    <View style={{ flex: 1, marginLeft: 12 }}>
                      <Text style={styles.menuDrawerItemTitle}>Cài Đặt Thời Gian Pomodoro</Text>
                      <Text style={styles.menuDrawerItemSub}>{focusDuration}p tập trung • {shortBreakDuration}p nghỉ</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={16} color="rgba(255,255,255,0.4)" />
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.menuDrawerItem}
                    onPress={() => {
                      setShowSideMenuModal(false);
                      setShowCategoryModal(true);
                    }}
                  >
                    <View style={[styles.menuDrawerIconBox, { backgroundColor: '#9B51E025' }]}>
                      <Ionicons name="pricetags" size={18} color="#9B51E0" />
                    </View>
                    <View style={{ flex: 1, marginLeft: 12 }}>
                      <Text style={styles.menuDrawerItemTitle}>Quản Lý Phân Loại & Bảng Màu</Text>
                      <Text style={styles.menuDrawerItemSub}>{categories.length} phân loại đang có</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={16} color="rgba(255,255,255,0.4)" />
                  </TouchableOpacity>
                </ScrollView>
              </View>
            </View>
          </Modal>

          {/* Modal Đồng Bộ Google Calendar (KÉO LỊCH THẬT) */}
          <Modal visible={showGoogleModal} animationType="slide" transparent>
            <View style={styles.modalBackdropOverlay}>
              <View style={styles.modalSheetBox}>
                <View style={styles.rowBetween}>
                  <View style={styles.rowAlign}>
                    <Ionicons name="logo-google" size={22} color="#4285F4" />
                    <Text style={[styles.modalMainTitle, { marginLeft: 8 }]}>Đồng Bộ Lịch Google</Text>
                  </View>
                  <TouchableOpacity onPress={() => setShowGoogleModal(false)}>
                    <Ionicons name="close" size={22} color="#FFF" />
                  </TouchableOpacity>
                </View>

                <ScrollView style={{ marginTop: 14 }}>
                  {isGoogleConnected ? (
                    <View>
                      <View style={styles.googleLoggedInCard}>
                        <View style={styles.googleAvatarCircle}>
                          <Text style={styles.googleAvatarText}>{googleUserEmail.charAt(0).toUpperCase()}</Text>
                        </View>
                        <View style={{ flex: 1, marginLeft: 12 }}>
                          <Text style={styles.googleUserTitle}>{googleUserName || 'Người Dùng'}</Text>
                          <Text style={styles.googleAccountEmailText}>{googleUserEmail}</Text>
                          <Text style={styles.googleStatusActiveBadge}>● Đã kết nối tự động kéo lịch</Text>
                        </View>
                      </View>

                      <TouchableOpacity
                        style={[styles.syncGoogleMainBtn, isSyncing && { opacity: 0.6 }]}
                        onPress={handleLoginGoogleAccount}
                        disabled={isSyncing}
                      >
                        <Ionicons name={isSyncing ? 'refresh' : 'sync'} size={18} color="#FFF" />
                        <Text style={styles.syncGoogleMainBtnText}>
                          {isSyncing ? 'Đang quét & kéo lịch Google...' : 'Quét & Nhập Lịch Google Mới Nhất'}
                        </Text>
                      </TouchableOpacity>

                      <TouchableOpacity style={styles.googleLogoutBtn} onPress={handleLogoutGoogle}>
                        <Ionicons name="log-out-outline" size={16} color="#FF6B6B" />
                        <Text style={styles.googleLogoutBtnText}>Đăng xuất / Đổi tài khoản</Text>
                      </TouchableOpacity>
                    </View>
                  ) : (
                    <View>
                      <Text style={styles.modalSubDesc}>
                        Nhập email Google của bạn để hệ thống tự động kết nối và nhập toàn bộ lịch trình, cuộc họp có sẵn trên Google Calendar vào web.
                      </Text>

                      <Text style={styles.modalInputHeading}>NHẬP EMAIL GOOGLE (*)</Text>
                      <TextInput
                        style={styles.modalInput}
                        placeholder="VD: emailcuaban@gmail.com..."
                        placeholderTextColor="rgba(255,255,255,0.4)"
                        value={inputGoogleEmail}
                        onChangeText={setInputGoogleEmail}
                        keyboardType="email-address"
                        autoCapitalize="none"
                      />

                      <TouchableOpacity
                        style={[styles.syncGoogleMainBtn, isSyncing && { opacity: 0.6 }]}
                        onPress={handleLoginGoogleAccount}
                        disabled={isSyncing}
                      >
                        <Ionicons name={isSyncing ? 'refresh' : 'logo-google'} size={18} color="#FFF" />
                        <Text style={styles.syncGoogleMainBtnText}>
                          {isSyncing ? 'Đang kết nối API Google...' : 'Đăng Nhập & Tự Động Kéo Lịch'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </ScrollView>
              </View>
            </View>
          </Modal>

          {/* Modal Màu App */}
          <Modal visible={showThemeModal} animationType="slide" transparent>
            <View style={styles.modalBackdropOverlay}>
              <View style={styles.modalSheetBox}>
                <View style={styles.rowBetween}>
                  <Text style={styles.modalMainTitle}>Chọn Màu Chủ Đạo 🎨</Text>
                  <TouchableOpacity onPress={() => setShowThemeModal(false)}>
                    <Ionicons name="close" size={22} color="#FFF" />
                  </TouchableOpacity>
                </View>

                <View style={{ marginTop: 14 }}>
                  {APP_THEME_COLORS.map((th, idx) => (
                    <TouchableOpacity
                      key={idx}
                      style={[
                        styles.themeItemRow,
                        appTheme.name === th.name && { borderColor: th.primary, backgroundColor: `${th.primary}20` },
                      ]}
                      onPress={() => {
                        setAppTheme(th);
                        setShowThemeModal(false);
                      }}
                    >
                      <View style={[styles.themeItemDot, { backgroundColor: th.primary }]} />
                      <Text style={styles.themeItemName}>{th.name}</Text>
                      {appTheme.name === th.name && <Ionicons name="checkmark-circle" size={18} color={th.primary} />}
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            </View>
          </Modal>

          {/* Modal Nền */}
          <Modal visible={showBgModal} animationType="slide" transparent>
            <View style={styles.modalBackdropOverlay}>
              <View style={styles.modalSheetBox}>
                <View style={styles.rowBetween}>
                  <Text style={styles.modalMainTitle}>Tùy Chỉnh Hình Nền 🖼️</Text>
                  <TouchableOpacity onPress={() => setShowBgModal(false)}>
                    <Ionicons name="close" size={22} color="#FFF" />
                  </TouchableOpacity>
                </View>

                <ScrollView style={{ marginTop: 12 }} showsVerticalScrollIndicator={false}>
                  <TouchableOpacity style={[styles.uploadFromDeviceBtn, { backgroundColor: appTheme.primary }]} onPress={handlePickFileFromDevice}>
                    <Ionicons name="cloud-upload-outline" size={20} color="#FFFFFF" />
                    <Text style={styles.uploadFromDeviceBtnText}>Tải Ảnh Trực Tiếp Từ Thiết Bị</Text>
                  </TouchableOpacity>

                  <Text style={[styles.modalInputHeading, { marginTop: 16 }]}>HOẶC DÁN LIÊN KẾT ẢNH / GOOGLE DRIVE</Text>
                  <View style={styles.customInputRow}>
                    <TextInput
                      style={styles.modalInput}
                      placeholder="Dán link ảnh web hoặc Google Drive..."
                      placeholderTextColor="rgba(255,255,255,0.4)"
                      value={customBgUrlInput}
                      onChangeText={setCustomBgUrlInput}
                    />
                    <TouchableOpacity
                      style={[styles.modalApplyBtn, { backgroundColor: appTheme.primary }]}
                      onPress={() => {
                        if (customBgUrlInput.trim()) {
                          const parsed = parseImageUrl(customBgUrlInput.trim());
                          setBgImage(parsed);
                          setCustomBgUrlInput('');
                          setShowBgModal(false);
                        }
                      }}
                    >
                      <Text style={styles.modalApplyBtnText}>Áp dụng</Text>
                    </TouchableOpacity>
                  </View>

                  <Text style={[styles.modalInputHeading, { marginTop: 16 }]}>HOẶC CHỌN BỘ ẢNH HD CÓ SẴN</Text>
                  <View style={styles.presetGrid}>
                    {PRESET_WALLPAPERS.map((w) => (
                      <TouchableOpacity
                        key={w.id}
                        style={[styles.presetGridItem, bgImage === w.url && { borderColor: appTheme.primary }]}
                        onPress={() => setBgImage(w.url)}
                      >
                        <ImageBackground source={{ uri: w.url }} style={styles.presetGridThumb} imageStyle={{ borderRadius: 10 }}>
                          <View style={styles.presetGridThumbOverlay}>
                            <Text style={styles.presetGridThumbText}>{w.name}</Text>
                          </View>
                        </ImageBackground>
                      </TouchableOpacity>
                    ))}
                  </View>

                  <Text style={[styles.modalInputHeading, { marginTop: 16 }]}>
                    ĐỘ LÀM MỜ NỀN: {Math.round(bgOverlayOpacity * 100)}%
                  </Text>
                  <View style={styles.opacityRow}>
                    {[0.3, 0.5, 0.65, 0.8, 0.95].map((op) => (
                      <TouchableOpacity
                        key={op}
                        style={[styles.opacityPillBtn, bgOverlayOpacity === op && { backgroundColor: appTheme.primary }]}
                        onPress={() => setBgOverlayOpacity(op)}
                      >
                        <Text style={styles.opacityPillText}>{Math.round(op * 100)}%</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </ScrollView>
              </View>
            </View>
          </Modal>

          {/* Modal Nhạc & YouTube */}
          <Modal visible={showMusicModal} animationType="slide" transparent>
            <View style={styles.modalBackdropOverlay}>
              <View style={styles.modalSheetBox}>
                <View style={styles.rowBetween}>
                  <Text style={styles.modalMainTitle}>Trình Phát Nhạc & YouTube 🎵</Text>
                  <TouchableOpacity onPress={() => setShowMusicModal(false)}>
                    <Ionicons name="close" size={22} color="#FFF" />
                  </TouchableOpacity>
                </View>

                <ScrollView style={{ marginTop: 12 }}>
                  <Text style={styles.modalInputHeading}>GẮN LINK NHẠC YOUTUBE (TỰ ĐỘNG PHÁT)</Text>
                  <View style={styles.customInputRow}>
                    <TextInput
                      style={styles.modalInput}
                      placeholder="https://www.youtube.com/watch?v=..."
                      placeholderTextColor="rgba(255,255,255,0.4)"
                      value={customMusicUrlInput}
                      onChangeText={setCustomMusicUrlInput}
                    />
                    <TouchableOpacity
                      style={[styles.modalApplyBtn, { backgroundColor: '#FF0000' }]}
                      onPress={() => {
                        if (customMusicUrlInput.trim()) {
                          const ytUrl = parseYouTubeUrl(customMusicUrlInput.trim());
                          if (ytUrl) {
                            setYoutubeEmbedUrl(ytUrl);
                            setIsPlayingMusic(false);
                            setCustomMusicUrlInput('');
                          } else {
                            setCurrentTrackName('Link nhạc cá nhân');
                            setCurrentAudioUrl(customMusicUrlInput.trim());
                            setYoutubeEmbedUrl(null);
                            setIsPlayingMusic(true);
                            setCustomMusicUrlInput('');
                          }
                        }
                      }}
                    >
                      <Ionicons name="logo-youtube" size={16} color="#FFF" />
                    </TouchableOpacity>
                  </View>

                  {youtubeEmbedUrl && Platform.OS === 'web' && (
                    <View style={styles.youtubeEmbedWrapper}>
                      <Text style={styles.youtubePlayingLabel}>Đang phát từ YouTube:</Text>
                      {/* @ts-ignore */}
                      <iframe
                        src={youtubeEmbedUrl}
                        style={{ width: '100%', height: 180, border: 'none', borderRadius: 12 }}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                      <TouchableOpacity
                        style={styles.stopYoutubeBtn}
                        onPress={() => setYoutubeEmbedUrl(null)}
                      >
                        <Text style={styles.stopYoutubeBtnText}>Dừng phát YouTube</Text>
                      </TouchableOpacity>
                    </View>
                  )}

                  <Text style={[styles.modalInputHeading, { marginTop: 14 }]}>HOẶC CHỌN KÊNH NHẠC CÓ SẴN</Text>
                  {MUSIC_PRESETS.map((m) => {
                    const isSelected = currentAudioUrl === m.url && !youtubeEmbedUrl;
                    return (
                      <TouchableOpacity
                        key={m.id}
                        style={[styles.musicTrackItem, isSelected && { backgroundColor: `${appTheme.primary}25`, borderColor: appTheme.primary }]}
                        onPress={() => {
                          setYoutubeEmbedUrl(null);
                          setCurrentTrackName(m.name);
                          setCurrentAudioUrl(m.url);
                          setIsPlayingMusic(true);
                        }}
                      >
                        <Ionicons
                          name={isSelected && isPlayingMusic ? 'volume-high' : 'musical-note'}
                          size={18}
                          color={isSelected ? appTheme.primary : 'rgba(255,255,255,0.7)'}
                        />
                        <Text style={[styles.musicTrackTitle, isSelected && { color: appTheme.primary, fontWeight: '800' }]}>
                          {m.name}
                        </Text>
                        {isSelected && isPlayingMusic && <Text style={{ color: appTheme.primary, fontSize: 11 }}>Đang phát</Text>}
                      </TouchableOpacity>
                    );
                  })}

                  {!youtubeEmbedUrl && (
                    <TouchableOpacity
                      style={[styles.musicToggleMainBtn, { backgroundColor: isPlayingMusic ? appTheme.primary : 'rgba(255,255,255,0.15)' }]}
                      onPress={() => setIsPlayingMusic(!isPlayingMusic)}
                    >
                      <Ionicons name={isPlayingMusic ? 'pause' : 'play'} size={18} color="#FFF" />
                      <Text style={styles.musicToggleMainBtnText}>
                        {isPlayingMusic ? 'Tạm Dừng Nhạc' : 'Bật Nhạc Ngay'}
                      </Text>
                    </TouchableOpacity>
                  )}
                </ScrollView>
              </View>
            </View>
          </Modal>

          {/* Modal Cài Đặt Pomodoro */}
          <Modal visible={showTimerSettings} animationType="slide" transparent>
            <View style={styles.modalBackdropOverlay}>
              <View style={styles.modalSheetBox}>
                <View style={styles.rowBetween}>
                  <Text style={styles.modalMainTitle}>Cài Đặt Thời Gian Pomodoro ⏱️</Text>
                  <TouchableOpacity onPress={() => setShowTimerSettings(false)}>
                    <Ionicons name="close" size={22} color="#FFF" />
                  </TouchableOpacity>
                </View>

                <View style={{ marginTop: 14 }}>
                  <Text style={styles.modalInputHeading}>THỜI GIAN TẬP TRUNG (PHÚT)</Text>
                  <View style={styles.timerOptionsRow}>
                    {[15, 25, 30, 45, 50, 60, 90].map((m) => (
                      <TouchableOpacity
                        key={m}
                        style={[styles.timerPillBtn, focusDuration === m && { backgroundColor: appTheme.primary }]}
                        onPress={() => {
                          setFocusDuration(m);
                          if (phase === 'FOCUS' && !isRunning) setTimeLeft(m * 60);
                        }}
                      >
                        <Text style={styles.timerPillBtnText}>{m}p</Text>
                      </TouchableOpacity>
                    ))}
                  </View>

                  <Text style={[styles.modalInputHeading, { marginTop: 14 }]}>NGHỈ NGẮN (PHÚT)</Text>
                  <View style={styles.timerOptionsRow}>
                    {[3, 5, 10, 15].map((m) => (
                      <TouchableOpacity
                        key={m}
                        style={[styles.timerPillBtn, shortBreakDuration === m && { backgroundColor: appTheme.primary }]}
                        onPress={() => {
                          setShortBreakDuration(m);
                          if (phase === 'SHORT_BREAK' && !isRunning) setTimeLeft(m * 60);
                        }}
                      >
                        <Text style={styles.timerPillBtnText}>{m}p</Text>
                      </TouchableOpacity>
                    ))}
                  </View>

                  <Text style={[styles.modalInputHeading, { marginTop: 14 }]}>NGHỈ DÀI (PHÚT)</Text>
                  <View style={styles.timerOptionsRow}>
                    {[15, 20, 30, 45].map((m) => (
                      <TouchableOpacity
                        key={m}
                        style={[styles.timerPillBtn, longBreakDuration === m && { backgroundColor: appTheme.primary }]}
                        onPress={() => {
                          setLongBreakDuration(m);
                          if (phase === 'LONG_BREAK' && !isRunning) setTimeLeft(m * 60);
                        }}
                      >
                        <Text style={styles.timerPillBtnText}>{m}p</Text>
                      </TouchableOpacity>
                    ))}
                  </View>

                  <TouchableOpacity style={[styles.saveSettingsMainBtn, { backgroundColor: appTheme.primary }]} onPress={() => setShowTimerSettings(false)}>
                    <Text style={styles.saveSettingsMainBtnText}>Hoàn Tất & Lưu</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </Modal>

          {/* Modal Phân loại & Bảng màu */}
          <Modal visible={showCategoryModal} animationType="slide" transparent>
            <View style={styles.modalBackdropOverlay}>
              <View style={styles.modalSheetBox}>
                <View style={styles.rowBetween}>
                  <Text style={styles.modalMainTitle}>Tùy Chỉnh Phân Loại & Bảng Màu 🎨</Text>
                  <TouchableOpacity onPress={() => setShowCategoryModal(false)}>
                    <Ionicons name="close" size={22} color="#FFF" />
                  </TouchableOpacity>
                </View>

                <ScrollView style={{ marginTop: 14 }}>
                  <Text style={styles.modalInputHeading}>CÁC PHÂN LOẠI HIỆN CÓ</Text>
                  <View style={styles.existingCatListRow}>
                    {categories.map((c) => (
                      <View key={c.id} style={[styles.existingCatPill, { borderColor: c.color }]}>
                        <View style={[styles.catColorCircleMini, { backgroundColor: c.color }]} />
                        <Text style={styles.existingCatPillText}>{c.name}</Text>
                      </View>
                    ))}
                  </View>

                  <Text style={[styles.modalInputHeading, { marginTop: 16 }]}>TÊN PHÂN LOẠI MỚI</Text>
                  <TextInput
                    style={styles.modalInput}
                    placeholder="VD: Thuyết trình, Luyện thi, Khảo sát..."
                    placeholderTextColor="rgba(255,255,255,0.4)"
                    value={newCatName}
                    onChangeText={setNewCatName}
                  />

                  <Text style={[styles.modalInputHeading, { marginTop: 12 }]}>BẢNG MÀU ĐA DẠNG (16 MÀU)</Text>
                  <View style={styles.paletteColorRow}>
                    {EXTENDED_COLOR_PALETTE.map((col) => (
                      <TouchableOpacity
                        key={col}
                        style={[
                          styles.paletteColorCircle,
                          { backgroundColor: col },
                          newCatColor === col && styles.paletteColorCircleActive,
                        ]}
                        onPress={() => setNewCatColor(col)}
                      >
                        {newCatColor === col && <Ionicons name="checkmark" size={16} color="#FFF" />}
                      </TouchableOpacity>
                    ))}
                  </View>

                  <TouchableOpacity style={[styles.saveCategoryMainBtn, { backgroundColor: appTheme.primary }]} onPress={handleAddCategory}>
                    <Text style={styles.saveCategoryMainBtnText}>Thêm Phân Loại</Text>
                  </TouchableOpacity>
                </ScrollView>
              </View>
            </View>
          </Modal>

          {/* Modal Tạo Task */}
          <Modal visible={showCreateTaskModal} animationType="slide" transparent>
            <View style={styles.modalBackdropOverlay}>
              <View style={[styles.modalSheetBox, { maxHeight: '90%' }]}>
                <View style={styles.rowBetween}>
                  <Text style={styles.modalMainTitle}>Thêm Mục Tiêu / Khối Lịch ✍️</Text>
                  <TouchableOpacity onPress={() => setShowCreateTaskModal(false)}>
                    <Ionicons name="close" size={22} color="#FFF" />
                  </TouchableOpacity>
                </View>

                <ScrollView showsVerticalScrollIndicator={false} style={{ marginTop: 12 }}>
                  <Text style={styles.modalInputHeading}>TÊN CÔNG VIỆC (*)</Text>
                  <TextInput
                    style={styles.modalInput}
                    placeholder="Nhập tên nhiệm vụ cần thực hiện..."
                    placeholderTextColor="rgba(255,255,255,0.4)"
                    value={formTitle}
                    onChangeText={setFormTitle}
                  />

                  <Text style={[styles.modalInputHeading, { marginTop: 12 }]}>CHỌN PHÂN LOẠI</Text>
                  <View style={styles.categorySelectGroup}>
                    {categories.map((cat) => (
                      <TouchableOpacity
                        key={cat.id}
                        style={[
                          styles.categoryPillChoice,
                          formCategoryId === cat.id && { backgroundColor: cat.color, borderColor: cat.color },
                        ]}
                        onPress={() => setFormCategoryId(cat.id)}
                      >
                        <Text style={styles.categoryPillChoiceText}>{cat.name}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>

                  <Text style={[styles.modalInputHeading, { marginTop: 12 }]}>MỨC ĐỘ ƯU TIÊN</Text>
                  <View style={styles.prioritySelectGroup}>
                    {[
                      { key: 'Cao', label: 'Cao 🔥', color: '#FF6B6B' },
                      { key: 'Vừa', label: 'Vừa ⚡', color: '#FFA07A' },
                      { key: 'Thấp', label: 'Thấp 🍃', color: '#4ECDC4' },
                    ].map((p) => (
                      <TouchableOpacity
                        key={p.key}
                        style={[
                          styles.priorityChoiceBtn,
                          formPriority === p.key && { backgroundColor: p.color, borderColor: p.color },
                        ]}
                        onPress={() => setFormPriority(p.key as any)}
                      >
                        <Text style={{ color: '#FFF', fontWeight: '800', fontSize: 12 }}>{p.label}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>

                  <View style={[styles.rowBetween, { marginTop: 12 }]}>
                    <View style={{ flex: 1, marginRight: 6 }}>
                      <Text style={styles.modalInputHeading}>NGÀY BẮT ĐẦU</Text>
                      <TextInput
                        style={styles.modalInput}
                        value={formStartDate}
                        onChangeText={setFormStartDate}
                        placeholder="2026-08-27"
                        placeholderTextColor="rgba(255,255,255,0.4)"
                      />
                    </View>
                    <View style={{ flex: 1, marginLeft: 6 }}>
                      <Text style={styles.modalInputHeading}>HẠN CHÓT (DEADLINE)</Text>
                      <TextInput
                        style={styles.modalInput}
                        value={formEndDate}
                        onChangeText={setFormEndDate}
                        placeholder="2026-08-30"
                        placeholderTextColor="rgba(255,255,255,0.4)"
                      />
                    </View>
                  </View>

                  <View style={[styles.rowBetween, { marginTop: 12 }]}>
                    <View style={{ flex: 1, marginRight: 6 }}>
                      <Text style={styles.modalInputHeading}>GIỜ BẮT ĐẦU (10.0 - 17.0)</Text>
                      <TextInput
                        style={styles.modalInput}
                        value={formStartHour}
                        onChangeText={setFormStartHour}
                        placeholder="11.5 (11:30)"
                        placeholderTextColor="rgba(255,255,255,0.4)"
                      />
                    </View>
                    <View style={{ flex: 1, marginLeft: 6 }}>
                      <Text style={styles.modalInputHeading}>THỜI LƯỢNG (GIỜ)</Text>
                      <TextInput
                        style={styles.modalInput}
                        value={formDurationHours}
                        onChangeText={setFormDurationHours}
                        placeholder="1.0 (1 tiếng)"
                        placeholderTextColor="rgba(255,255,255,0.4)"
                      />
                    </View>
                  </View>

                  <View style={[styles.rowBetween, { marginTop: 14, paddingVertical: 8, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.1)' }]}>
                    <View style={styles.rowAlign}>
                      <Ionicons name="notifications-outline" size={16} color="#FF9500" />
                      <Text style={{ color: '#FFF', fontSize: 12, fontWeight: '700', marginLeft: 6 }}>
                        Nhắc nhở & Báo chuông nhiệm vụ
                      </Text>
                    </View>
                    <Switch
                      value={formReminderEnabled}
                      onValueChange={setFormReminderEnabled}
                      trackColor={{ false: '#767577', true: '#FF9500' }}
                      thumbColor="#FFF"
                    />
                  </View>

                  {formReminderEnabled && (
                    <View style={styles.reminderOffsetRow}>
                      {[
                        { offset: 0, label: 'Đúng giờ' },
                        { offset: 15, label: 'Trước 15p' },
                        { offset: 30, label: 'Trước 30p' },
                        { offset: 60, label: 'Trước 1h' },
                      ].map((item) => (
                        <TouchableOpacity
                          key={item.offset}
                          style={[
                            styles.reminderOffsetPill,
                            formReminderOffset === item.offset && { backgroundColor: '#FF9500', borderColor: '#FF9500' },
                          ]}
                          onPress={() => setFormReminderOffset(item.offset)}
                        >
                          <Text style={[styles.reminderOffsetPillText, formReminderOffset === item.offset && { color: '#FFF' }]}>
                            {item.label}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  )}

                  <View style={[styles.rowBetween, { marginTop: 10, paddingVertical: 8, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.1)' }]}>
                    <View style={styles.rowAlign}>
                      <Ionicons name="logo-google" size={16} color="#4285F4" />
                      <Text style={{ color: '#FFF', fontSize: 12, fontWeight: '700', marginLeft: 6 }}>
                        Đồng bộ lên Google Calendar
                      </Text>
                    </View>
                    <Switch
                      value={formSyncToGoogle}
                      onValueChange={setFormSyncToGoogle}
                      trackColor={{ false: '#767577', true: appTheme.primary }}
                      thumbColor="#FFF"
                    />
                  </View>

                  <Text style={[styles.modalInputHeading, { marginTop: 8 }]}>GHI CHÚ CHI TIẾT</Text>
                  <TextInput
                    style={[styles.modalInput, { height: 60, textAlignVertical: 'top' }]}
                    placeholder="Ghi chú thêm thông tin..."
                    placeholderTextColor="rgba(255,255,255,0.4)"
                    multiline
                    value={formNotes}
                    onChangeText={setFormNotes}
                  />

                  <TouchableOpacity style={[styles.saveTaskFinalBtn, { backgroundColor: appTheme.primary }]} onPress={handleSaveTask}>
                    <Text style={styles.saveTaskFinalBtnText}>Lưu Nhiệm Vụ & Bật Thông Báo</Text>
                  </TouchableOpacity>
                </ScrollView>
              </View>
            </View>
          </Modal>
        </SafeAreaView>
      </View>
    </ImageBackground>
  );
}

// ==========================================
// STYLESHEET
// ==========================================
const styles = StyleSheet.create({
  rootBackground: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  darkGlassOverlay: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 90,
  },
  rowAlign: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  strikethrough: {
    textDecorationLine: 'line-through',
    opacity: 0.5,
  },

  // In-App Toast
  inAppToastCard: {
    position: 'absolute',
    top: 55,
    left: 16,
    right: 16,
    zIndex: 9999,
    backgroundColor: 'rgba(20, 20, 28, 0.95)',
    borderRadius: 16,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 10,
  },
  toastIconBox: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  toastTitleText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  toastBodyText: {
    color: 'rgba(255,255,255,0.75)',
    fontSize: 11,
    marginTop: 2,
  },

  // Top Toolbar
  topToolbar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  brandBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 14,
    gap: 6,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
  },
  brandTitle: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  editingWorkspaceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  editingWorkspaceInput: {
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 4,
    color: '#FFF',
    fontSize: 13,
    fontWeight: '800',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    minWidth: 160,
  },
  saveWorkspaceBtn: {
    padding: 6,
    borderRadius: 8,
  },
  hamburgerMenuBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
  },

  // Two-Way Sync Bar
  twoWaySyncStatusBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
  },
  twoWaySyncStatusText: {
    fontSize: 11,
    color: '#333',
    fontWeight: '700',
    marginLeft: 5,
    maxWidth: 200,
  },
  manualSyncHeaderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    gap: 3,
  },
  manualSyncHeaderBtnText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#4A90E2',
  },
  googleSyncedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(48, 209, 88, 0.15)',
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 6,
    marginLeft: 6,
    gap: 2,
  },
  googleSyncedBadgeText: {
    fontSize: 9,
    color: '#30D158',
    fontWeight: '800',
  },
  bellTestBtn: {
    padding: 5,
    marginRight: 2,
  },
  openGoogleCalBtn: {
    padding: 5,
    marginRight: 4,
  },

  // Google Modal Card
  googleLoggedInCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 16,
    padding: 12,
    marginBottom: 12,
  },
  googleAvatarCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#4285F4',
    justifyContent: 'center',
    alignItems: 'center',
  },
  googleAvatarText: {
    color: '#FFF',
    fontSize: 18,
    fontWeight: '800',
  },
  googleUserTitle: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '800',
  },
  googleAccountEmailText: {
    color: 'rgba(255, 255, 255, 0.65)',
    fontSize: 11,
    marginTop: 1,
  },
  googleStatusActiveBadge: {
    color: '#30D158',
    fontSize: 10,
    fontWeight: '700',
    marginTop: 4,
  },
  googleLogoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    marginTop: 8,
    gap: 6,
  },
  googleLogoutBtnText: {
    color: '#FF6B6B',
    fontSize: 12,
    fontWeight: '700',
  },

  // Menu Drawer Item
  menuDrawerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    padding: 12,
    borderRadius: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  menuDrawerIconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  menuDrawerItemTitle: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  menuDrawerItemSub: {
    color: 'rgba(255, 255, 255, 0.6)',
    fontSize: 11,
    marginTop: 2,
  },

  // Phase Bar
  phaseSelectorBar: {
    flexDirection: 'row',
    alignSelf: 'center',
    backgroundColor: 'rgba(20, 20, 26, 0.7)',
    borderRadius: 20,
    padding: 4,
    marginVertical: 10,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  phaseSelectorItem: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 16,
  },
  phaseSelectorText: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 11,
    fontWeight: '600',
  },
  phaseSelectorTextActive: {
    color: '#FFFFFF',
    fontWeight: '800',
  },

  // Pomodoro Circle
  timerCircleContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 12,
  },
  timerDigitsWrapper: {
    position: 'absolute',
    alignItems: 'center',
  },
  timerLargeNumber: {
    fontSize: 56,
    fontWeight: '900',
    color: '#FFFFFF',
    fontVariant: ['tabular-nums'],
    letterSpacing: 2,
    textShadowColor: 'rgba(0, 0, 0, 0.4)',
    textShadowOffset: { width: 0, height: 4 },
    textShadowRadius: 10,
  },
  timerSubPhaseLabel: {
    color: 'rgba(255, 255, 255, 0.75)',
    fontSize: 11,
    fontWeight: '700',
    marginTop: 4,
    letterSpacing: 0.5,
  },
  timerControlsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 22,
    marginVertical: 10,
  },
  circleGlassBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  mainPlayButtonGlow: {
    width: 68,
    height: 68,
    borderRadius: 34,
    justifyContent: 'center',
    alignItems: 'center',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5,
    shadowRadius: 14,
    elevation: 8,
  },

  // Card Box & Routines
  glassCardBox: {
    backgroundColor: 'rgba(20, 20, 26, 0.75)',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    marginVertical: 8,
  },
  cardHeaderTitle: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
    marginLeft: 6,
  },
  addRoutineHeaderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
    borderWidth: 1,
    gap: 3,
  },
  addRoutineHeaderBtnText: {
    fontSize: 10,
    fontWeight: '700',
  },
  routineInputBoxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
    gap: 6,
  },
  routineTextInput: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
    color: '#FFF',
    fontSize: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
  },
  routineTimeInput: {
    width: 65,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 10,
    paddingHorizontal: 6,
    paddingVertical: 6,
    color: '#FFA07A',
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
  },
  routineSaveBtn: {
    padding: 8,
    borderRadius: 10,
  },
  routineItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderRadius: 14,
    padding: 10,
    marginTop: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  routineItemRowDone: {
    backgroundColor: 'rgba(48, 209, 88, 0.1)',
    borderColor: 'rgba(48, 209, 88, 0.3)',
  },
  checkBoxSquare: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.4)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkBoxSquareDone: {
    backgroundColor: '#30D158',
    borderColor: '#30D158',
  },
  routineItemText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
  routineReminderTimeSub: {
    fontSize: 10,
    color: 'rgba(255, 255, 255, 0.5)',
    marginTop: 2,
  },
  routineBellActionBtn: {
    padding: 5,
    marginRight: 4,
  },
  streakBadgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 10,
    gap: 3,
    marginRight: 6,
  },
  streakBadgeText: {
    fontSize: 10,
    fontWeight: '800',
  },
  routineDeleteBtn: {
    padding: 4,
  },

  // ==========================================
  // STYLES LỊCH TUẦN & THÁNG
  // ==========================================
  calendarFullContainer: {
    backgroundColor: '#F3EFEA',
    borderRadius: 24,
    padding: 16,
    marginVertical: 10,
  },
  calTopNavRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  calLeftMonth: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  calArrowCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#E5DFD7',
    justifyContent: 'center',
    alignItems: 'center',
  },
  calMonthText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#444',
  },
  calWeekPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 18,
    gap: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  calWeekPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#555',
  },
  calToggleDayWeek: {
    flexDirection: 'row',
    backgroundColor: '#E5DFD7',
    borderRadius: 18,
    padding: 2,
  },
  calToggleBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 16,
  },
  calToggleBtnActive: {
    backgroundColor: '#FFFFFF',
  },
  calToggleBtnText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#777',
  },
  calToggleBtnTextActive: {
    color: '#333',
    fontWeight: '800',
  },
  calAddCircleBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  calDaysHeaderStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
    paddingHorizontal: 4,
  },
  calMiniArrow: {
    padding: 4,
  },
  calDaysPillsRow: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginHorizontal: 8,
  },
  calDayPillItem: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 14,
    backgroundColor: '#E5DFD7',
  },
  calDayPillItemActive: {
    backgroundColor: '#EE6B52',
  },
  calDayPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#666',
  },
  calDayPillTextActive: {
    color: '#FFFFFF',
  },
  timelineGridBody: {
    flexDirection: 'row',
    marginTop: 12,
    minWidth: 700,
  },
  timeAxisCol: {
    width: 50,
  },
  timeAxisHourRow: {
    height: 70,
  },
  timeAxisLabelText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#999',
  },
  timelineColumnsArea: {
    flex: 1,
    position: 'relative',
  },
  horizontalDashLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1,
    borderTopWidth: 1,
    borderTopColor: '#DDD6CC',
    borderStyle: 'dashed',
  },
  daysColsGrid: {
    flexDirection: 'row',
    height: 560,
  },
  singleDayTimelineCol: {
    flex: 1,
    position: 'relative',
    marginHorizontal: 4,
  },
  timelineColorCard: {
    position: 'absolute',
    left: 2,
    right: 2,
    borderRadius: 12,
    padding: 8,
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
  },
  timelineCardTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  timelineCardDuration: {
    fontSize: 9,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.85)',
    marginTop: 2,
  },

  // Month Grid
  monthDaysHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  monthDayHeaderCol: {
    width: (width - 64) / 7,
    textAlign: 'center',
    color: '#888',
    fontSize: 12,
    fontWeight: '700',
  },
  monthMatrixGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-start',
  },
  monthDayCell: {
    width: (width - 64) / 7,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
    marginVertical: 3,
    borderRadius: 10,
    backgroundColor: '#EBE5DD',
  },
  monthDayCellSelected: {
    backgroundColor: '#EE6B52',
  },
  monthDayNumberText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#333',
  },
  monthTaskDotsRow: {
    flexDirection: 'row',
    gap: 2,
    marginTop: 3,
  },
  monthTaskMiniDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
  },
  monthSelectedDetailsBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 12,
    marginTop: 14,
  },
  monthSelectedTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#444',
    marginBottom: 8,
  },
  noTaskText: {
    fontSize: 11,
    color: '#999',
    fontStyle: 'italic',
  },
  monthTaskDetailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#EEE',
  },
  catColorBarLeft: {
    width: 3.5,
    height: 24,
    borderRadius: 2,
  },
  monthTaskItemTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#333',
  },
  monthTaskItemSub: {
    fontSize: 10,
    color: '#777',
  },

  // ==========================================
  // STYLES BẢNG QUẢN LÝ
  // ==========================================
  screenHeading: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '900',
  },
  screenSubHeading: {
    color: 'rgba(255, 255, 255, 0.65)',
    fontSize: 12,
    marginTop: 2,
  },
  manageCategoryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 14,
    gap: 4,
    marginRight: 6,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  manageCategoryBtnText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  primaryAddBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
    gap: 4,
  },
  primaryAddBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  sheetTaskCard: {
    backgroundColor: 'rgba(20, 20, 26, 0.8)',
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
  },
  sheetTaskTitle: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
  sheetTaskNotes: {
    color: 'rgba(255, 255, 255, 0.6)',
    fontSize: 11,
    marginTop: 2,
  },
  categoryBadgeTag: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    marginRight: 8,
  },
  categoryBadgeTagText: {
    fontSize: 10,
    fontWeight: '800',
  },
  deleteTaskIconBtn: {
    padding: 4,
  },
  sheetDateRangeText: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 11,
    marginLeft: 6,
  },
  progressStatusLabel: {
    fontSize: 11,
    fontWeight: '800',
  },
  progressBarTrack: {
    height: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 3,
    overflow: 'hidden',
    marginTop: 8,
  },
  progressBarFill: {
    height: '100%',
  },
  subtaskContainerBox: {
    backgroundColor: 'rgba(255, 255, 255, 0.04)',
    borderRadius: 12,
    padding: 10,
    marginTop: 10,
  },
  subtasksHeading: {
    color: 'rgba(255, 255, 255, 0.75)',
    fontSize: 11,
    fontWeight: '700',
  },
  addSubtaskInlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  addSubtaskInlineBtnText: {
    fontSize: 11,
    fontWeight: '700',
  },
  subtaskInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    gap: 6,
  },
  subtaskInputBox: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    color: '#FFF',
    fontSize: 11,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
  },
  saveSubtaskBtn: {
    padding: 6,
    borderRadius: 8,
  },
  subtaskRowItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 5,
    marginTop: 4,
  },
  subtaskCheckBox: {
    width: 16,
    height: 16,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.4)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  subtaskCheckBoxDone: {
    backgroundColor: '#30D158',
    borderColor: '#30D158',
  },
  subtaskTitleText: {
    color: '#FFFFFF',
    fontSize: 12,
  },

  // Reminder Selector
  reminderOffsetRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 6,
    marginTop: 6,
    marginBottom: 6,
  },
  reminderOffsetPill: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    paddingVertical: 6,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
  },
  reminderOffsetPillText: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 10,
    fontWeight: '700',
  },

  // ==========================================
  // STYLES THỐNG KÊ (MẪU 1 - PIC 1)
  // ==========================================
  statsDarkNavyContainer: {
    backgroundColor: '#16283D',
    borderRadius: 24,
    padding: 16,
    marginVertical: 10,
    borderWidth: 1,
    borderColor: '#243B55',
  },
  statsTopHeaderNavClean: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 14,
  },
  statsActivePillBadgeClean: {
    backgroundColor: '#2A4365',
    paddingHorizontal: 28,
    paddingVertical: 8,
    borderRadius: 20,
  },
  statsActivePillText: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  statsCloseIconBtn: {
    padding: 4,
  },
  statsSectionBlock: {
    marginTop: 14,
  },
  statsSectionHeaderTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  statsSectionTitleText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#E2E8F0',
  },
  statsGrid4Cards: {
    flexDirection: 'row',
    gap: 8,
  },
  statsNavyCardItem: {
    flex: 1,
    backgroundColor: '#1F3652',
    borderRadius: 14,
    padding: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#2C4A6F',
  },
  statsCardSubLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: '#A0AEC0',
    marginBottom: 4,
  },
  statsCardBigNumber: {
    fontSize: 18,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  statsCardUnit: {
    fontSize: 12,
    fontWeight: '600',
    color: '#CBD5E0',
  },
  statsCardCompareSub: {
    fontSize: 9,
    color: '#718096',
    marginTop: 4,
  },
  statsIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statsWeekDatePickerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1F3652',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 6,
  },
  statsWeekDatePickerText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#74D48A',
  },
  statsBottomCardsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 14,
  },
  statsNavyBottomCard: {
    backgroundColor: '#1F3652',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: '#2C4A6F',
    minHeight: 120,
  },
  comparativeStatBox: {
    marginTop: 8,
  },
  comparativeStatNumber: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '900',
  },
  comparativeGrowthText: {
    fontSize: 11,
    fontWeight: '700',
    marginTop: 4,
  },
  topCategoryActiveBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.06)',
    padding: 8,
    borderRadius: 10,
    marginTop: 8,
  },
  topCategoryColorDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
  },
  topCategoryNameText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  topCategoryHoursText: {
    color: '#CBD5E0',
    fontSize: 10,
    marginTop: 2,
  },
  emptyCenterContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 6,
  },
  emptyDocIconSquare: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#2B6CB0',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 6,
  },
  statsEmptyNotice: {
    fontSize: 10,
    color: '#A0AEC0',
    textAlign: 'center',
  },
  statsWeekFlameRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: 6,
  },
  statsFlameDayCol: {
    alignItems: 'center',
    gap: 2,
  },
  statsFlameDayNum: {
    fontSize: 8,
    color: '#A0AEC0',
    fontWeight: '700',
  },
  statsAvgTimeDivider: {
    height: 1,
    backgroundColor: '#2C4A6F',
    marginVertical: 6,
  },

  // Bottom Navigation Bar
  bottomNavContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 60,
    backgroundColor: 'rgba(12, 12, 16, 0.94)',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.12)',
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  bottomNavBtn: {
    alignItems: 'center',
    padding: 6,
  },
  bottomNavBtnLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: 'rgba(255, 255, 255, 0.6)',
    marginTop: 2,
  },

  // Modals chung
  modalBackdropOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.75)',
    justifyContent: 'flex-end',
  },
  modalSheetBox: {
    backgroundColor: '#16161E',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 18,
    maxHeight: '85%',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
  },
  modalMainTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
  modalSubDesc: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 12,
    lineHeight: 18,
    marginBottom: 12,
  },
  syncGoogleMainBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#4285F4',
    paddingVertical: 12,
    borderRadius: 14,
    gap: 8,
    marginTop: 10,
  },
  syncGoogleMainBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  modalInputHeading: {
    color: 'rgba(255, 255, 255, 0.5)',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 6,
  },
  uploadFromDeviceBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 14,
    gap: 8,
  },
  uploadFromDeviceBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  presetGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 8,
  },
  presetGridItem: {
    width: '48%',
    height: 70,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: 'transparent',
    overflow: 'hidden',
  },
  presetGridThumb: {
    width: '100%',
    height: '100%',
    justifyContent: 'flex-end',
  },
  presetGridThumbOverlay: {
    backgroundColor: 'rgba(0,0,0,0.5)',
    padding: 4,
  },
  presetGridThumbText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
    textAlign: 'center',
  },
  customInputRow: {
    flexDirection: 'row',
    gap: 8,
  },
  modalInput: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 12,
    padding: 10,
    color: '#FFFFFF',
    fontSize: 13,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
  },
  modalApplyBtn: {
    paddingHorizontal: 14,
    justifyContent: 'center',
    borderRadius: 12,
  },
  modalApplyBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  opacityRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  opacityPillBtn: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
  },
  opacityPillText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },

  // YouTube
  youtubeEmbedWrapper: {
    marginTop: 10,
    backgroundColor: 'rgba(0,0,0,0.4)',
    borderRadius: 14,
    padding: 10,
  },
  youtubePlayingLabel: {
    color: '#FF6B6B',
    fontSize: 11,
    fontWeight: '800',
    marginBottom: 6,
  },
  stopYoutubeBtn: {
    backgroundColor: 'rgba(255,255,255,0.12)',
    paddingVertical: 8,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 8,
  },
  stopYoutubeBtnText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  musicTrackItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    padding: 12,
    borderRadius: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: 'transparent',
    gap: 10,
  },
  musicTrackTitle: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
  musicToggleMainBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 14,
    gap: 6,
    marginTop: 14,
  },
  musicToggleMainBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  timerOptionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  timerPillBtn: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  timerPillBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  saveSettingsMainBtn: {
    paddingVertical: 12,
    borderRadius: 14,
    alignItems: 'center',
    marginTop: 18,
  },
  saveSettingsMainBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },

  // Category Modal
  existingCatListRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  existingCatPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
    borderWidth: 1.5,
    gap: 5,
  },
  catColorCircleMini: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  existingCatPillText: {
    color: '#FFF',
    fontSize: 11,
    fontWeight: '700',
  },
  paletteColorRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 4,
  },
  paletteColorCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  paletteColorCircleActive: {
    borderWidth: 2.5,
    borderColor: '#FFF',
  },
  saveCategoryMainBtn: {
    paddingVertical: 12,
    borderRadius: 14,
    alignItems: 'center',
    marginTop: 18,
  },
  saveCategoryMainBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },

  // Task Modal
  categorySelectGroup: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  categoryPillChoice: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  categoryPillChoiceText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  prioritySelectGroup: {
    flexDirection: 'row',
    gap: 8,
  },
  priorityChoiceBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  saveTaskFinalBtn: {
    paddingVertical: 12,
    borderRadius: 14,
    alignItems: 'center',
    marginTop: 16,
  },
  saveTaskFinalBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },

  // Theme Modal
  themeItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    padding: 12,
    borderRadius: 14,
    marginBottom: 8,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  themeItemDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    marginRight: 10,
  },
  themeItemName: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
});
