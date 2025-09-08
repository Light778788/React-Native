import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
export default function Splash() {
  const router = useRouter();


  // useEffect(() => {
  //   const timer = setTimeout(() => {
  //     router.replace('/auth/login');
  //   }, 2500);

  //   return () => clearTimeout(timer);
  // }, [router]);

   useEffect(() => {
    const checkLoginStatus = async () => {
      try {
        const flag = await AsyncStorage.getItem('username');
        
        

        console.log('Login flag:', flag);
        const delay = 2500;

        setTimeout(() => {
          if (flag) {
            router.replace('/home');
          } else {
            router.replace('/auth/webviewlogin');
          }
        }, delay);
      } catch (error) {
        console.error('Failed to read login flag:', error);
        router.replace('/auth/webviewlogin'); // fallback
      }
    };

    checkLoginStatus();
  }, [router]);

  return (
    <View style={styles.container}>
      <Image
        source={require('../../assets/river.gif')}
        style={styles.image}
        contentFit="cover"
        resizeMode="cover"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center', // center vertically
    alignItems: 'center',     // center horizontally
  },
  image: {
    width: 250,   // set your desired width
    height: 250,  // set your desired height
    borderRadius: 16, // optional: rounded corners
  },
});