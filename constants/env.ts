import Constants from 'expo-constants';
export const ENV = Constants.expoConfig?.extra?.ENVIRONMENT || 'prod';
export const API_BASE = Constants.expoConfig?.extra?.API_URL ?? 'http://ps-app-dev-test-cloud-env.eba-q23bavwq.ap-south-1.elasticbeanstalk.com';
export const API_BASE_dev = Constants.expoConfig?.extra?.API_URL ?? 'http://10.70.68.86:5000';
 
 
{/*
    ENV === 'dev'
  ? console.log('your message here', data)
  : sendLog('info', `your message here: ${JSON.stringify(data)}`);
 
    
    
    ENV === 'dev'
  ? console.error('your error message here', err)
  : sendLog('error', `your error message here: ${err}`);
 
*/}