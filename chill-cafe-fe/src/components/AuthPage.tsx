import React, { useId, useState } from 'react';
import {
  TOKEN_STORAGE_KEY,
  USER_STORAGE_KEY,
  extractApiErrorMessage,
  loginAccount,
  signUpAccount,
} from '../api/cafeApi';
import type { AvatarId, UserProfile } from '../types';

interface AuthPageProps {
  onAuthSuccess: (user: UserProfile) => void;
}

interface AvatarOption {
  id: AvatarId;
  name: string;
  role: string;
}

const AVATAR_OPTIONS: AvatarOption[] = [
  {
    id: 'avatar_1',
    name: 'Barista Ấm Áp',
    role: 'Áo len & tạp dề',
  },
  {
    id: 'avatar_2',
    name: 'Mọt Sách Lofi',
    role: 'Kính & hoodie rêu',
  },
  {
    id: 'avatar_3',
    name: 'Nàng Thơ Pastel',
    role: 'Tóc dài & váy kem',
  },
  {
    id: 'avatar_4',
    name: 'Cô Nàng Yếm',
    role: 'Tóc buộc & yếm jean',
  },
];

export default function AuthPage({ onAuthSuccess }: AuthPageProps) {
  const [mode, setMode] = useState<'login' | 'signup'>('login');

  // Login form state
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  // Sign Up form state
  const [signupUsername, setSignupUsername] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [showSignupPassword, setShowSignupPassword] = useState(false);
  const [displayName, setDisplayName] = useState('');
  const [avatarId, setAvatarId] = useState<AvatarId>('avatar_1');

  // UI feedback state
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const formHeadingId = useId();
  const errorId = useId();

  const switchMode = (nextMode: 'login' | 'signup') => {
    setMode(nextMode);
    setErrorMessage(null);
  };

  const handleLoginSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmedUser = loginUsername.trim();

    if (!trimmedUser || !loginPassword) {
      setErrorMessage('Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu.');
      return;
    }

    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      const user = await loginAccount({
        username: trimmedUser,
        password: loginPassword,
      });

      localStorage.setItem(TOKEN_STORAGE_KEY, user.token);
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
      onAuthSuccess(user);
    } catch (error) {
      setErrorMessage(
        extractApiErrorMessage(error, 'Sai tài khoản hoặc mật khẩu.'),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSignUpSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmedUser = signupUsername.trim();
    const trimmedDisplay = displayName.trim();

    if (!trimmedUser || !signupPassword || !trimmedDisplay) {
      setErrorMessage('Vui lòng điền đầy đủ tài khoản, mật khẩu và tên hiển thị.');
      return;
    }

    if (signupPassword.length < 6) {
      setErrorMessage('Mật khẩu cần tối thiểu 6 ký tự.');
      return;
    }

    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      const user = await signUpAccount({
        username: trimmedUser,
        password: signupPassword,
        displayName: trimmedDisplay,
        avatarId,
      });

      localStorage.setItem(TOKEN_STORAGE_KEY, user.token);
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
      onAuthSuccess(user);
    } catch (error) {
      setErrorMessage(
        extractApiErrorMessage(error, 'Đăng ký thất bại, tên đăng nhập có thể đã tồn tại.'),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#16100c] text-[#f5eadc] flex items-center justify-center p-4 relative overflow-hidden">
      {/* Warm Cozy Lofi Ambient Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[38rem] h-[22rem] rounded-full bg-amber-500/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 right-1/4 w-[26rem] h-[18rem] rounded-full bg-orange-700/15 blur-3xl"
      />

      <div className="relative w-full max-w-md rounded-3xl border border-amber-900/50 bg-[#211712]/90 backdrop-blur-md shadow-2xl p-6 sm:p-8">
        {/* Brand Header */}
        <header className="text-center mb-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-400/25 text-amber-300 text-xs font-medium mb-3">
            <span aria-hidden="true">☕</span>
            <span>Cozy Lofi Study Space</span>
          </div>
          <h1 id={formHeadingId} className="text-2xl sm:text-3xl font-bold tracking-tight text-amber-100">
            Chill Cafe
          </h1>
          <p className="text-sm text-stone-400 mt-1">
            {mode === 'login'
              ? 'Quay lại góc bàn quen thuộc của bạn'
              : 'Chọn nhân vật và bắt đầu phiên học tập'}
          </p>
        </header>

        {/* Tabs: Login / Sign Up */}
        <div
          role="tablist"
          aria-label="Chế độ xác thực"
          className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#150e0b] border border-amber-950/80 mb-6"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            onClick={() => switchMode('login')}
            className={`py-2.5 text-sm font-semibold rounded-lg transition cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-400 ${mode === 'login'
              ? 'bg-amber-500 text-stone-950 shadow-sm'
              : 'text-stone-400 hover:text-amber-200'
              }`}
          >
            Đăng nhập
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'signup'}
            onClick={() => switchMode('signup')}
            className={`py-2.5 text-sm font-semibold rounded-lg transition cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-400 ${mode === 'signup'
              ? 'bg-amber-500 text-stone-950 shadow-sm'
              : 'text-stone-400 hover:text-amber-200'
              }`}
          >
            Đăng ký
          </button>
        </div>

        {/* Error Announcement */}
        {errorMessage && (
          <div
            id={errorId}
            role="alert"
            aria-live="polite"
            className="mb-4 rounded-xl border border-rose-500/40 bg-rose-950/50 px-3.5 py-2.5 text-xs text-rose-200"
          >
            {errorMessage}
          </div>
        )}

        {/* LOGIN FORM */}
        {mode === 'login' ? (
          <form
            method="POST"
            aria-labelledby={formHeadingId}
            onSubmit={handleLoginSubmit}
            className="space-y-4"
            noValidate
          >
            <div>
              <label htmlFor="login-username" className="block text-xs font-medium text-amber-200/90 mb-1.5">
                Tên đăng nhập <span aria-hidden="true" className="text-amber-400">*</span>
              </label>
              <input
                id="login-username"
                name="username"
                type="text"
                required
                autoComplete="username"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                enterKeyHint="next"
                value={loginUsername}
                onChange={(e) => {
                  setLoginUsername(e.target.value);
                  if (errorMessage) setErrorMessage(null);
                }}
                placeholder="vd: lofi_student"
                className="w-full min-h-11 rounded-xl border border-amber-900/60 bg-[#140e0b] px-3.5 py-2.5 text-base text-amber-50 placeholder:text-stone-500 focus-visible:outline-2 focus-visible:outline-amber-400"
              />
            </div>

            <div>
              <label htmlFor="login-password" className="block text-xs font-medium text-amber-200/90 mb-1.5">
                Mật khẩu <span aria-hidden="true" className="text-amber-400">*</span>
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  name="password"
                  type={showLoginPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  enterKeyHint="done"
                  value={loginPassword}
                  onChange={(e) => {
                    setLoginPassword(e.target.value);
                    if (errorMessage) setErrorMessage(null);
                  }}
                  placeholder="Nhập mật khẩu"
                  className="w-full min-h-11 rounded-xl border border-amber-900/60 bg-[#140e0b] pl-3.5 pr-16 py-2.5 text-base text-amber-50 placeholder:text-stone-500 focus-visible:outline-2 focus-visible:outline-amber-400"
                />
                <button
                  type="button"
                  aria-pressed={showLoginPassword}
                  aria-label={showLoginPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                  onClick={() => setShowLoginPassword((prev) => !prev)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 px-2.5 py-1 text-xs font-medium text-amber-300/80 hover:text-amber-200 rounded-lg cursor-pointer"
                >
                  {showLoginPassword ? 'Ẩn' : 'Hiện'}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full min-h-12 mt-2 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-stone-950 font-bold text-sm transition shadow-lg shadow-amber-950/40 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
            >
              {isSubmitting ? 'Đang vào quán...' : 'Đăng nhập vào quán'}
            </button>
          </form>
        ) : (
          /* SIGN UP FORM */
          <form
            method="POST"
            aria-labelledby={formHeadingId}
            onSubmit={handleSignUpSubmit}
            className="space-y-4"
            noValidate
          >
            <div>
              <label htmlFor="signup-username" className="block text-xs font-medium text-amber-200/90 mb-1.5">
                Tên đăng nhập <span aria-hidden="true" className="text-amber-400">*</span>
              </label>
              <input
                id="signup-username"
                name="username"
                type="text"
                required
                autoComplete="username"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                enterKeyHint="next"
                value={signupUsername}
                onChange={(e) => {
                  setSignupUsername(e.target.value);
                  if (errorMessage) setErrorMessage(null);
                }}
                placeholder="vd: chill_coder"
                className="w-full min-h-11 rounded-xl border border-amber-900/60 bg-[#140e0b] px-3.5 py-2.5 text-base text-amber-50 placeholder:text-stone-500 focus-visible:outline-2 focus-visible:outline-amber-400"
              />
            </div>

            <div>
              <label htmlFor="signup-display-name" className="block text-xs font-medium text-amber-200/90 mb-1.5">
                Tên hiển thị trong quán <span aria-hidden="true" className="text-amber-400">*</span>
              </label>
              <input
                id="signup-display-name"
                name="displayName"
                type="text"
                required
                autoComplete="name"
                enterKeyHint="next"
                value={displayName}
                onChange={(e) => {
                  setDisplayName(e.target.value);
                  if (errorMessage) setErrorMessage(null);
                }}
                placeholder="vd: Minh Anh"
                className="w-full min-h-11 rounded-xl border border-amber-900/60 bg-[#140e0b] px-3.5 py-2.5 text-base text-amber-50 placeholder:text-stone-500 focus-visible:outline-2 focus-visible:outline-amber-400"
              />
            </div>

            <div>
              <label htmlFor="signup-password" className="block text-xs font-medium text-amber-200/90 mb-1.5">
                Mật khẩu <span aria-hidden="true" className="text-amber-400">*</span>
              </label>
              <p id="signup-password-hint" className="text-[11px] text-stone-400 mb-1.5">
                Tối thiểu 6 ký tự.
              </p>
              <div className="relative">
                <input
                  id="signup-password"
                  name="password"
                  type={showSignupPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  autoComplete="new-password"
                  aria-describedby="signup-password-hint"
                  enterKeyHint="next"
                  value={signupPassword}
                  onChange={(e) => {
                    setSignupPassword(e.target.value);
                    if (errorMessage) setErrorMessage(null);
                  }}
                  placeholder="Tạo mật khẩu mới"
                  className="w-full min-h-11 rounded-xl border border-amber-900/60 bg-[#140e0b] pl-3.5 pr-16 py-2.5 text-base text-amber-50 placeholder:text-stone-500 focus-visible:outline-2 focus-visible:outline-amber-400"
                />
                <button
                  type="button"
                  aria-pressed={showSignupPassword}
                  aria-label={showSignupPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                  onClick={() => setShowSignupPassword((prev) => !prev)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 px-2.5 py-1 text-xs font-medium text-amber-300/80 hover:text-amber-200 rounded-lg cursor-pointer"
                >
                  {showSignupPassword ? 'Ẩn' : 'Hiện'}
                </button>
              </div>
            </div>

            {/* Avatar Picker */}
            <fieldset>
              <legend className="text-xs font-medium text-amber-200/90 mb-2">
                Chọn nhân vật của bạn
              </legend>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {AVATAR_OPTIONS.map((option) => {
                  const isSelected = avatarId === option.id;
                  const inputId = `avatar-radio-${option.id}`;

                  return (
                    <label
                      key={option.id}
                      htmlFor={inputId}
                      className={`relative flex flex-col items-center p-2 rounded-xl border text-center cursor-pointer transition focus-within:outline-2 focus-within:outline-amber-400 ${isSelected
                        ? 'bg-amber-500/15 border-amber-400 shadow-inner'
                        : 'bg-[#140e0b] border-amber-900/50 hover:border-amber-700/70'
                        }`}
                    >
                      <input
                        id={inputId}
                        type="radio"
                        name="avatarId"
                        value={option.id}
                        checked={isSelected}
                        onChange={() => setAvatarId(option.id)}
                        className="sr-only"
                      />
                      <div className="w-12 h-14 rounded-lg bg-[#2a1d17] border border-amber-900/40 flex items-center justify-center overflow-hidden mb-1.5">
                        <img
                          src={`/assets/${option.id}.png`}
                          alt={option.name}
                          className="w-8 h-12 object-contain"
                          style={{ imageRendering: 'pixelated' }}
                        />
                      </div>
                      <span className="text-[11px] font-semibold text-amber-100 leading-tight">
                        {option.name}
                      </span>
                      <span className="text-[10px] text-stone-400 mt-0.5 leading-tight">
                        {option.role}
                      </span>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full min-h-12 mt-2 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-60 text-stone-950 font-bold text-sm transition shadow-lg shadow-amber-950/40 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
            >
              {isSubmitting ? 'Đang tạo tài khoản...' : 'Đăng ký & Vào quán'}
            </button>
          </form>
        )}

        <p className="text-center text-[11px] text-stone-500 mt-5">
          Kết nối trực tiếp tới máy chủ Chill Cafe (Spring Boot REST API).
        </p>
      </div>
    </main>
  );
}
