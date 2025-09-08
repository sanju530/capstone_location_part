import React, { useState, useEffect } from "react";
import { StyleSheet, Text, View, Button, Linking, Alert } from "react-native";
import * as Location from "expo-location";
import { Audio } from "expo-av";

export default function App() {
  const [location, setLocation] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);
  const [recording, setRecording] = useState(null);
  const [audioUri, setAudioUri] = useState(null);

  // Fetch location
  const getLocation = async () => {
    try {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        setErrorMsg("Permission to access location was denied");
        return;
      }

      let loc = await Location.getCurrentPositionAsync({});
      setLocation(loc.coords);
    } catch (err) {
      setErrorMsg(err.message);
    }
  };

  // Start recording
  const startRecording = async () => {
    try {
      await Audio.requestPermissionsAsync();
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });

      const { recording } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );
      setRecording(recording);
    } catch (err) {
      console.error("Failed to start recording", err);
    }
  };

  // Stop recording
  const stopRecording = async () => {
    if (!recording) return;
    await recording.stopAndUnloadAsync();
    const uri = recording.getURI();
    setAudioUri(uri);
    setRecording(null);
  };

  // Upload audio + location
  const uploadData = async () => {
    if (!audioUri || !location) {
      Alert.alert("Missing Data", "Record audio and fetch location first!");
      return;
    }

    try {
      const formData = new FormData();
      formData.append("latitude", location.latitude);
      formData.append("longitude", location.longitude);

      formData.append("audio", {
        uri: audioUri,
        name: "recording.m4a",
        type: "audio/m4a",
      });

      const response = await fetch("http://<YOUR-SERVER-IP>:5000/upload", {
        method: "POST",
        body: formData,
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });

      if (response.ok) {
        Alert.alert("✅ Success", "Audio + Location uploaded!");
      } else {
        Alert.alert("❌ Failed", "Server error while uploading");
      }
    } catch (err) {
      console.error(err);
      Alert.alert("Error", err.message);
    }
  };

  useEffect(() => {
    getLocation();
  }, []);

  let text = "Waiting for location...";
  let mapsUrl = "";
  if (errorMsg) {
    text = errorMsg;
  } else if (location) {
    text = `Latitude: ${location.latitude}, Longitude: ${location.longitude}`;
    mapsUrl = `https://www.google.com/maps?q=${location.latitude},${location.longitude}`;
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>📍 GPS + 🎙️ Audio Recorder</Text>
      <Text>{text}</Text>

      {mapsUrl ? (
        <Button title="Open in Google Maps" onPress={() => Linking.openURL(mapsUrl)} />
      ) : (
        <Button title="Get Location" onPress={getLocation} />
      )}

      {recording ? (
        <Button title="Stop Recording" onPress={stopRecording} color="red" />
      ) : (
        <Button title="Start Recording" onPress={startRecording} />
      )}

      {audioUri && (
        <Button title="Upload to Server" onPress={uploadData} color="green" />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
  },
  title: {
    fontSize: 20,
    marginBottom: 20,
    fontWeight: "bold",
  },
});
