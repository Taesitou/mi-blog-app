import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Button,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';

// Cambia esto por tu URL de Vercel cuando la tengas
const API_URL = 'https://tomasespinosa-blog.vercel.app/api';

export default function Index() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  
  // Form fields
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [category, setCategory] = useState('');
  const [content, setContent] = useState('');
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadedImages, setUploadedImages] = useState<string[]>([]);

  const handleLogin = async () => {
    if (!password) {
      Alert.alert('Error', 'Introduce la contraseña');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/auth`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });

      const data = await response.json();

      if (data.success) {
        setIsLoggedIn(true);
        Alert.alert('Éxito', 'Acceso concedido');
      } else {
        Alert.alert('Error', 'Contraseña incorrecta');
      }
    } catch (error) {
      Alert.alert('Error', 'No se pudo conectar al servidor');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleImageUpload = async () => {
    try {
      // Pedir permisos
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Error', 'Necesitamos permisos para acceder a tus imágenes');
        return;
      }

      // Seleccionar imagen
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        quality: 0.8,
      });

      if (result.canceled) return;

      setUploadingImage(true);

      // Preparar FormData
      const formData = new FormData();
      const uri = result.assets[0].uri;
      const filename = uri.split('/').pop() || 'image.jpg';
      const match = /\.(\w+)$/.exec(filename);
      const type = match ? `image/${match[1]}` : 'image/jpeg';

      formData.append('image', {
        uri,
        name: filename,
        type,
      } as any);

      // Subir imagen
      const response = await fetch(`${API_URL}/images/upload`, {
        method: 'POST',
        body: formData,
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      const data = await response.json();

      if (response.ok) {
        const imageMarkdown = `![${filename}](${data.url})`;
        setUploadedImages([...uploadedImages, imageMarkdown]);
        Alert.alert(
          'Éxito',
          `Imagen subida: ${data.fileName}\n\nMarkdown copiado. Pégalo en tu contenido.`,
          [
            {
              text: 'OK',
              onPress: () => {
                // Agregar al final del contenido
                setContent(content + '\n\n' + imageMarkdown);
              },
            },
          ]
        );
      } else {
        Alert.alert('Error', data.error || 'Error al subir imagen');
      }
    } catch (error) {
      Alert.alert('Error', 'No se pudo subir la imagen');
      console.error(error);
    } finally {
      setUploadingImage(false);
    }
  };

  const handleCreatePost = async () => {
    if (!title || !category || !content) {
      Alert.alert('Error', 'Completa todos los campos');
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/posts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          date,
          category,
          content,
        }),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        Alert.alert('Éxito', `Artículo "${title}" creado correctamente`);
        // Limpiar formulario
        setTitle('');
        setCategory('');
        setContent('');
        setDate(new Date().toISOString().split('T')[0]);
      } else {
        Alert.alert('Error', data.error || 'Error al crear el post');
      }
    } catch (error) {
      Alert.alert('Error', 'No se pudo crear el artículo');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  // Pantalla de login
  if (!isLoggedIn) {
    return (
      <SafeAreaView style={styles.loginContainer}>
        <Text style={styles.loginTitle}>Blog Admin</Text>
        <TextInput
          style={styles.input}
          placeholder="Contraseña"
          secureTextEntry
          value={password}
          onChangeText={setPassword}
          onSubmitEditing={handleLogin}
          editable={!loading}
        />
        <TouchableOpacity
          style={[styles.button, loading && styles.buttonDisabled]}
          onPress={handleLogin}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="white" />
          ) : (
            <Text style={styles.buttonText}>Entrar</Text>
          )}
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  // Pantalla de creación de artículos
  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.flex}
      >
        <ScrollView style={styles.scrollView}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Crear Artículo</Text>
          <TouchableOpacity
            style={styles.logoutButton}
            onPress={() => setIsLoggedIn(false)}
          >
            <Text style={styles.logoutText}>Cerrar</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.label}>Título</Text>
        <TextInput
          style={styles.input}
          placeholder="Mi nuevo artículo"
          value={title}
          onChangeText={setTitle}
        />

        <Text style={styles.label}>Fecha</Text>
        <TextInput
          style={styles.input}
          placeholder="YYYY-MM-DD"
          value={date}
          onChangeText={setDate}
        />

        <Text style={styles.label}>Categoría</Text>
        <TextInput
          style={styles.input}
          placeholder="software, design, tech..."
          value={category}
          onChangeText={setCategory}
        />

        <Text style={styles.label}>Contenido (Markdown)</Text>
        <TextInput
          style={[styles.input, styles.textArea, styles.contentArea]}
          placeholder={"# Título\n\nTu contenido aquí..."}
          value={content}
          onChangeText={setContent}
          multiline
          numberOfLines={10}
        />

        <TouchableOpacity
          style={[styles.imageButton, uploadingImage && styles.buttonDisabled]}
          onPress={handleImageUpload}
          disabled={uploadingImage}
        >
          {uploadingImage ? (
            <ActivityIndicator color="white" />
          ) : (
            <Text style={styles.buttonText}>📷 Subir Imagen</Text>
          )}
        </TouchableOpacity>

        {uploadedImages.length > 0 && (
          <View style={styles.uploadedImagesContainer}>
            <Text style={styles.uploadedImagesTitle}>Imágenes subidas:</Text>
            {uploadedImages.map((img, idx) => (
              <Text key={idx} style={styles.uploadedImageText}>{img}</Text>
            ))}
          </View>
        )}

        <TouchableOpacity
          style={[styles.button, loading && styles.buttonDisabled]}
          onPress={handleCreatePost}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="white" />
          ) : (
            <Text style={styles.buttonText}>Publicar Artículo</Text>
          )}
        </TouchableOpacity>

        <View style={styles.spacer} />
      </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  flex: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
    padding: 20,
  },
  loginContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#f5f5f5',
  },
  loginTitle: {
    fontSize: 32,
    fontWeight: 'bold',
    marginBottom: 30,
    color: '#171717',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#171717',
  },
  logoutButton: {
    padding: 8,
  },
  logoutText: {
    color: '#dc2626',
    fontSize: 14,
    fontWeight: '600',
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
    marginTop: 12,
    color: '#171717',
  },
  input: {
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
  },
  textArea: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  contentArea: {
    minHeight: 200,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    fontSize: 14,
  },
  button: {
    backgroundColor: '#171717',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 20,
  },
  imageButton: {
    backgroundColor: '#3b82f6',
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 16,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  buttonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  uploadedImagesContainer: {
    backgroundColor: 'white',
    padding: 12,
    borderRadius: 8,
    marginTop: 12,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  uploadedImagesTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
    color: '#171717',
  },
  uploadedImageText: {
    fontSize: 11,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    backgroundColor: '#f5f5f5',
    padding: 6,
    borderRadius: 4,
    marginBottom: 4,
  },
  spacer: {
    height: 60,
  },
});
