import React, { useState } from 'react';
import { Alert, SafeAreaView, StyleSheet, Text, TextInput, View } from 'react-native';
import { PlushCushionCard, PlushTextureOverlay, PurlaAppIcon } from '../../src/components/AndroidPlush';
import { PlushButton } from '../../src/components/PlushKit';
import { useAndroidPurla } from '../../src/context/AndroidPurlaContext';

export default function WelcomeScreen() {
  const { signIn, theme, plushTexture } = useAndroidPurla();
  const [identifier, setIdentifier] = useState('alex@purla.app');
  const [password, setPassword] = useState('PurlaSoft2026!');
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    setLoading(true);
    try {
      await signIn(identifier, password);
    } catch (err: any) {
      Alert.alert('Sign in failed', err?.message || 'Check your credentials and server URL');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.canvas }]}>
      <PlushTextureOverlay enabled={plushTexture} theme={theme} />

      <PlushCushionCard theme={theme} plushTexture={plushTexture} tone="surfacePlush" style={styles.card}>
        <View style={styles.headerRow}>
          <PurlaAppIcon size={54} />
          <View>
            <Text style={[styles.brand, { color: theme.textPrimary }]}>PURLA</Text>
            <Text style={[styles.cardTitle, { color: theme.textSecondary }]}>Enter PURLA</Text>
          </View>
        </View>

        <TextInput
          value={identifier}
          onChangeText={setIdentifier}
          placeholder="Email or @username"
          placeholderTextColor={theme.textMuted}
          autoCapitalize="none"
          style={[
            styles.input,
            { backgroundColor: theme.feltInset, color: theme.textPrimary, borderColor: theme.borderStrong },
          ]}
        />
        <TextInput
          value={password}
          onChangeText={setPassword}
          placeholder="Password"
          placeholderTextColor={theme.textMuted}
          secureTextEntry
          style={[
            styles.input,
            { backgroundColor: theme.feltInset, color: theme.textPrimary, borderColor: theme.borderStrong },
          ]}
        />
        <PlushButton
          variant="primary"
          size="lg"
          label={loading ? 'Signing in...' : 'Sign in'}
          loading={loading}
          theme={theme}
          plushTexture={plushTexture}
          onPress={handleLogin}
        />
      </PlushCushionCard>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, justifyContent: 'center' },
  card: { padding: 24, borderRadius: 28, gap: 14 },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 4 },
  brand: { fontSize: 22, fontWeight: '800', letterSpacing: 0.4 },
  cardTitle: { fontSize: 15, fontWeight: '600' },
  input: { borderRadius: 16, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 13, fontSize: 15 },
});
