import { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { mobileApi } from '../api/client';
import { useMobileAuth } from '../context/MobileAuthContext';

function formatCountdown(seconds: number) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return mins > 0 ? `${mins}m ${String(secs).padStart(2, '0')}s` : `${secs}s`;
}

export default function LoginScreen() {
  const { login } = useMobileAuth();
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('dev@example.com');
  const [password, setPassword] = useState('Password123!');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [retrySeconds, setRetrySeconds] = useState(0);

  useEffect(() => {
    if (retrySeconds <= 0) return;
    const timer = setInterval(() => {
      setRetrySeconds((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [retrySeconds]);

  const toggleMode = () => {
    const nextMode = !isRegister;
    setIsRegister(nextMode);
    setErrorMsg('');
    setShowPassword(false);
    if (nextMode) {
      setName('');
      setEmail('');
      setPassword('');
    } else {
      setEmail('dev@example.com');
      setPassword('Password123!');
    }
  };

  const handleSubmit = async () => {
    if (retrySeconds > 0) return;
    setBusy(true);
    setErrorMsg('');
    try {
      if (isRegister) {
        await mobileApi.post('/auth/register', {
          name: name.trim(),
          email: email.trim(),
          password,
        });
      }
      await login(email.trim(), password);
    } catch (err: any) {
      const status = err?.response?.status;
      if (status === 429) {
        const headerVal =
          err?.response?.headers?.['retry-after'] ||
          err?.response?.headers?.['ratelimit-reset'];
        const parsedSeconds = Number(headerVal);
        const waitSeconds = !Number.isNaN(parsedSeconds) && parsedSeconds > 0 ? parsedSeconds : 60;
        setRetrySeconds(waitSeconds);
        setErrorMsg('');
        return;
      }

      const data = err?.response?.data;
      const detailMsg = Array.isArray(data?.details)
        ? data.details.map((d: any) => d.message || d).join(', ')
        : data?.errors
          ? Object.values(data.errors).flat().join(', ')
          : null;
      setErrorMsg(detailMsg || data?.message || err?.message || 'Unable to authenticate');
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.inner}>
        <View style={styles.logoBadge}>
          <Ionicons name="wallet" size={28} color="#10b981" />
        </View>
        <Text style={styles.brand}>Salary Mitra</Text>
        <Text style={styles.subtitle}>
          {isRegister ? 'Create your financial workspace' : 'Track salary, EMIs, and daily spend'}
        </Text>

        <View style={styles.card}>
          {retrySeconds > 0 ? (
            <View style={styles.rateLimitBox}>
              <Ionicons name="time-outline" size={16} color="#fbbf24" />
              <Text style={styles.rateLimitText}>
                Too many attempts. Try again in {formatCountdown(retrySeconds)}.
              </Text>
            </View>
          ) : null}

          {errorMsg && retrySeconds === 0 ? (
            <View style={styles.errorBox}>
              <Ionicons name="alert-circle" size={16} color="#f87171" />
              <Text style={styles.errorText}>{errorMsg}</Text>
            </View>
          ) : null}

          {isRegister && (
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>FULL NAME</Text>
              <TextInput
                style={styles.input}
                placeholder="Devraj Singh"
                placeholderTextColor="#475569"
                value={name}
                onChangeText={setName}
              />
            </View>
          )}

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>EMAIL</Text>
            <TextInput
              style={styles.input}
              placeholder="you@example.com"
              placeholderTextColor="#475569"
              autoCapitalize="none"
              keyboardType="email-address"
              value={email}
              onChangeText={setEmail}
            />
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>PASSWORD</Text>
            <View style={styles.passwordWrapper}>
              <TextInput
                style={styles.passwordInput}
                placeholder="Min 8 chars (e.g., Password123!)"
                placeholderTextColor="#475569"
                secureTextEntry={!showPassword}
                value={password}
                onChangeText={setPassword}
              />
              <TouchableOpacity
                onPress={() => setShowPassword((prev) => !prev)}
                style={styles.eyeBtn}
                accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
              >
                <Ionicons name={showPassword ? 'eye-off' : 'eye'} size={20} color="#94a3b8" />
              </TouchableOpacity>
            </View>
            {isRegister && (
              <Text style={styles.hintText}>
                Use at least 8 characters with uppercase, lowercase, a number, and a symbol.
              </Text>
            )}
          </View>

          <TouchableOpacity
            style={[styles.primaryBtn, (busy || retrySeconds > 0) && styles.primaryBtnDisabled]}
            onPress={handleSubmit}
            disabled={busy || retrySeconds > 0}
          >
            <Text style={styles.primaryBtnText}>
              {retrySeconds > 0
                ? `Locked (${formatCountdown(retrySeconds)})`
                : busy
                  ? 'Authenticating...'
                  : isRegister
                    ? 'Create Account'
                    : 'Sign In'}
            </Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={styles.switchBtn} onPress={toggleMode}>
          <Text style={styles.switchText}>
            {isRegister ? 'Already have an account? ' : "Don't have an account? "}
            <Text style={{ color: '#10b981', fontWeight: '700' }}>
              {isRegister ? 'Sign In' : 'Register'}
            </Text>
          </Text>
        </TouchableOpacity>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#090d16' },
  inner: { flex: 1, justifyContent: 'center', padding: 24, maxWidth: 440, width: '100%', alignSelf: 'center' },
  logoBadge: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.3)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  brand: { fontSize: 28, fontWeight: '800', color: '#f8fafc', letterSpacing: -0.5 },
  subtitle: { fontSize: 14, color: '#94a3b8', marginTop: 4, marginBottom: 24 },
  card: {
    backgroundColor: '#111827',
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: '#1f2937',
    gap: 16,
  },
  rateLimitBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(245, 158, 11, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.3)',
    padding: 12,
    borderRadius: 12,
  },
  rateLimitText: { color: '#fde68a', fontSize: 13, flex: 1, fontVariant: ['tabular-nums'] },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(248, 113, 113, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(248, 113, 113, 0.3)',
    padding: 12,
    borderRadius: 12,
  },
  errorText: { color: '#fca5a5', fontSize: 13, flex: 1 },
  fieldGroup: { gap: 6 },
  label: { fontSize: 11, fontWeight: '700', color: '#94a3b8', letterSpacing: 0.8 },
  input: {
    backgroundColor: '#090d16',
    color: '#f8fafc',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#1f2937',
    fontSize: 15,
  },
  passwordWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#090d16',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#1f2937',
  },
  passwordInput: {
    flex: 1,
    color: '#f8fafc',
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
  },
  eyeBtn: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  hintText: { fontSize: 11, color: '#64748b', marginTop: 2 },
  primaryBtn: {
    backgroundColor: '#10b981',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 4,
  },
  primaryBtnDisabled: {
    opacity: 0.5,
  },
  primaryBtnText: { color: '#042f2e', fontWeight: '800', fontSize: 15 },
  switchBtn: { marginTop: 20, alignItems: 'center' },
  switchText: { color: '#94a3b8', fontSize: 14 },
});