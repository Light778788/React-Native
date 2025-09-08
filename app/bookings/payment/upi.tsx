 
import { TextField } from '@/app/components/input';
import Typography from '@/constants/typography';
import { router } from 'expo-router';
import React, { useState, useEffect, useRef } from 'react';
import { Image, Text, TouchableOpacity, View, Linking, TouchableWithoutFeedback, Keyboard } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import WhatsappIcon from '@/app/components/Whatsapp';
import { API_BASE } from '@/constants/env';
import { useLocalSearchParams } from 'expo-router';
import { getValidAccessToken } from '@/app/auth/auth.service';
import AsyncStorage from '@react-native-async-storage/async-storage';
import AnimatedButtonsFooter from '@/app/components/footerbtn';
 
 

 
export default function UpiPaymentScreen() {
  const [amount, setAmount] = useState('2500');
  const [qrCode, setQrCode] = useState('');
  const [linkId, setLinkId] = useState('');
  const [paymentLink, setPaymentLink] = useState('');
  const [loading, setLoading] = useState(false);
const { firstName, lastName, phone,email, pincode, vehicleColor, paymentMode , leadId,followupId,testrideId} = useLocalSearchParams();
const documentStorageKey = `testride_docs_${testrideId}`;
const pollingRef = useRef<number | null>(null);
 
 
console.log('Email44:',email);


async function parseJsonSafe(res: Response) {
  const text = await res.text(); // always read text first
  try {
    return { json: JSON.parse(text), raw: text, ok: true };
  } catch {
    return { json: null, raw: text, ok: false };
  }
}

async function fetchJson(url: string, options?: RequestInit) {
  const res = await fetch(url, {
    headers: { Accept: "application/json", ...(options?.headers || {}) },
    ...options,
  });
  const { json, raw, ok } = await parseJsonSafe(res);
  if (!res.ok || !ok || !json) {
    // log first 500 chars for debugging
    const snippet = raw?.slice(0, 500);
    throw new Error(
      `HTTP ${res.status} ${res.statusText} at ${url}\n` +
      `Non-JSON or error body:\n${snippet}`
    );
  }
  return json;
}

const rupeesToPaise = (v: number | string) =>
  Math.max(0, Math.round(Number(v) * 100));

const clearSavedDocuments = async () => {
  try {
    await AsyncStorage.removeItem(documentStorageKey);
    console.log('🗑️ Cleared saved documents for testride:', testrideId);
  } catch (error) {
    console.error('Error clearing saved documents:', error);
  }
};
 
 
const updateTestDriveStatus = async (token: string): Promise<boolean> => {
  try {
    const userProfile = await AsyncStorage.getItem('userProfile');
    if (!userProfile) throw new Error('User profile not found');
    const { UserId } = JSON.parse(userProfile);
    if (!testrideId || !UserId) {
      console.error('Missing testrideId or userId for status update');
      return false;
    }
 
    // Convert display date/time to API format
    const formatDateForAPI = (): string => {
      return new Date().toISOString().split('T')[0];
    };
 
    // Helper function to format time for API (24 hour format HH:MM)
    const formatTimeForAPI = (): string => {
      const now = new Date();
      return `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
    };
 
 
    const payload = {
      UserId: UserId,
      TestDriveId: testrideId,
      TestDriveStatus: 'Completed',
      TestDriveDate: formatDateForAPI(),
      TestDriveTime: formatTimeForAPI(),
      StartTestDrive: false,
      CompleteTestDrive: true
    };
 
    console.log('🔄 Updating test ride status:', payload);
 
    const response = await fetch(`${API_BASE}/api/data/UpdateTestDrive`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
 
    if (!response.ok) throw new Error(`API error ${response.status}`);
   
    const result = await response.json();
    if (result.StatusCode === 200) {
      // Clear saved documents after successful completion
      await clearSavedDocuments();
      return true;
    } else {
      throw new Error(result.StatusMessage || 'Failed to complete test ride');
    }
  } catch (error) {
    console.error('❌ Failed to update test ride status:', error);
    return false;
  }
};
 
  const updateFollowUpStatus = async () => {
    try {
      console.log('Updating follow-up status for ID:', followupId);
       const userProfile = await AsyncStorage.getItem('userProfile');
      if (!userProfile) throw new Error('User profile not found');
      const { UserId } = JSON.parse(userProfile);
      console.log('User ID:', UserId);
      const requestBody = {
        UserId: UserId,
        FollowUpId: followupId,
        FollowUpStatusCompleted: true
      };
 
      console.log('Updating follow-up with:', requestBody);
      const token = await getValidAccessToken();
 
      const response = await fetch(`${API_BASE}/api/data/UpdateFollowUp`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
      });
 
      const responseData = await response.json();
     
      if (response.ok && responseData.StatusCode === 200) {
        console.log('Follow-up updated successfully:', responseData);
        return { success: true, data: responseData };
      } else {
        console.error('Follow-up API Error:', responseData);
        return { success: false, error: responseData.StatusMessage || 'Failed to update follow-up' };
      }
    } catch (error) {
      console.error('Follow-up Network Error:', error);
      return { success: false, error: 'Network error occurred while updating follow-up' };
    }
  };
 
 
  const handleGenerateQR = async () => {
  setLoading(true);
  try {
    const response = await fetch(`${API_BASE}/api/payment/cashfree/create-link/upi`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        amount: Number(amount.replace(/,/g, '')),
        customer: {
          name: `${firstName || ''} ${lastName || ''}`.trim() || 'Customer',
          email: email || undefined,
          phone: phone || undefined,
        },
        expirySeconds: 60 * 60,
      }),
    });
 
    const data = await response.json();
 
    if (!response.ok) {
      console.error('create link failed', data);
      alert('Failed to create payment link');
      return;
    }
 
    const qr = data.qrCode || data.raw?.link_qrcode || data.raw?.link_qr_code || null;
    const id = data.linkId || data.raw?.link_id || data.raw?.cf_link_id || '';
    const link = data.paymentLink || data.raw?.link_url || '';
 
    if (!id) {
      alert('Bad link id from backend. Check logs.');
      console.warn('Cashfree create raw:', data);
      return;
    }
 
    setQrCode(qr);
    setLinkId(id);
    setPaymentLink(link);
 
    // start polling fallback
    startPolling(id);
  } catch (err) {
    console.error('QR error:', err);
    alert('Network error');
  } finally {
    setLoading(false);
  }
};
 
 
  const startPolling = (id: string) => {
  if (!id) return;
  stopPolling();
  // poll every 5s
  pollingRef.current = setInterval(async () => {
    try {
      console.log("id",id)
      const res = await fetch(`${API_BASE}/api/payment/cashfree/status/${encodeURIComponent(id)}`);
      const data = await res.json();

      console.log("Data",data)
 
      // unify status check (Cashfree may use 'PAID' etc)
      const status = (data.status || data.rawLink?.link_status || '').toString().toUpperCase();
      const paidOrder = data.paidOrder || null;
      const os = (paidOrder?.order_status || paidOrder?.status || "").toString().toUpperCase();
      const paid = ["PAID","SUCCESS","SETTLED","CAPTURED"].includes((data.status || "").toString().toUpperCase())
                || ["PAID","SUCCESS","SETTLED","CAPTURED"].includes(os);
      
 
      // if (paid) {
      //   stopPolling();
      //   const transactionId = paidOrder?.cf_order_id || paidOrder?.order_id || id;
      //   // finalize
      //   await handleConfirm(transactionId);
 
      //   // update testride/followup as before
      //   if (testrideId) {
      //     const token = await getValidAccessToken();
      //     if (token) {
      //       const updateSuccess = await updateTestDriveStatus(token);
      //       if (!updateSuccess) console.warn('⚠️ Test ride status update failed');
      //     }
      //   }
      //   if (followupId) updateFollowUpStatus();
      // }


      if (paid) {
        stopPolling();
      
        try {
          const userProfile = await AsyncStorage.getItem('userProfile');
          const { DealerCode } = JSON.parse(userProfile || '{}');
      console.log(DealerCode);
          // 1) Resolve order details using order_id if present, else fallback to linkId
          const idForDetails = paidOrder?.order_id || id; // 'id' here is your linkId
          const detailsRes = await fetch(
            `${API_BASE}/api/payment/cashfree/details/${encodeURIComponent(idForDetails)}`
          );
          const details = await detailsRes.json();
      
          if (!detailsRes.ok) {
            throw new Error(`Details lookup failed: ${details?.error || detailsRes.status}`);
          }
      
          // ✅ Make sure we have a real Cashfree order id
          const orderId = details.order_id || details.cf_order_id;
          if (!orderId) {
            console.error('Details payload missing order_id:', details);
            throw new Error('Could not resolve Cashfree order_id for Easy Split');
          }
      
          // 2) Compute fees/gst and net (in INR)
          const grossInr = Number(details.order_amount ?? amount);   // INR
          const gatewayFeeInr = Number(details.cf_charge ?? 0);      // INR (if you stored this)
          const gstInr = gatewayFeeInr * 0.18;
          const netInr = Math.max(0, grossInr - (gatewayFeeInr + gstInr));
      
          // 3) Prepare Easy Split payload in **paise**
          const rupeesToPaise = (v: number | string) =>
            Math.max(0, Math.round(Number(v) * 100));
      
          if (!DealerCode) {
            throw new Error('DealerCode missing from userProfile; cannot set vendorId');
          }
      
          const splitPayload = {
            orderId, // <-- now guaranteed
            splits: [
              {
                vendorId: DealerCode,
                amount: rupeesToPaise(netInr),
              },
            ],
          };
          console.log('✅ Easy Split payload:',splitPayload)
      
          // 4) Call Easy Split
          const splitRes = await fetch(`${API_BASE}/api/payment/cashfree/easy-split`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify(splitPayload),
          });
      
          const splitData = await splitRes.json();
          if (!splitRes.ok) {
            console.error('Easy Split API error', splitData);
            throw new Error(splitData?.error || 'Easy Split failed');
          }
          console.log('✅ Easy Split done:', splitData);
      
          // 5) Finalize & updates
          await handleConfirm(orderId); // pass the **orderId** you just resolved
          if (testrideId) {
            const token = await getValidAccessToken();
            if (token) {
              const ok = await updateTestDriveStatus(token);
              if (!ok) console.warn('⚠️ Test ride status update failed');
            }
          }
          if (followupId) await updateFollowUpStatus();
        } catch (err) {
          console.error('❌ Split/Finalize error:', err);
       
        }
      }
      
      
      
       

      
    } catch (err) {
      console.error('Polling error:', err);
    }
  }, 5000) as unknown as number;
};
 
const stopPolling = () => {
  if (pollingRef.current) {
    clearInterval(pollingRef.current);
    pollingRef.current = null;
  }
};
 
useEffect(() => {
  return () => stopPolling();
}, []);
 
 
const openPaymentLink = async () => {
  if (!paymentLink) {
    alert('No link generated yet');
    return;
  }
  try {
    await Linking.openURL(paymentLink);
  } catch (e) {
    console.warn('openURL failed', e);
    alert('Could not open link: ' + paymentLink);
  }
};
 
 
//   useEffect(() => {
//   const interval = setInterval(async () => {
//     if (!linkId) return;
 
//     try {
//       const res = await fetch(`${API_BASE}/api/payment/status/${linkId}`);
//       const data = await res.json();
 
//       if (data.status === 'paid') {
//         clearInterval(interval);
 
//         // Razorpay payment ID fallback
//         const transactionId = data.razorpay_payment_id || linkId;
//         handleConfirm(transactionId);
 
//          if (testrideId) {
//       const token = await getValidAccessToken();
//       if (token) {
//         const updateSuccess = await updateTestDriveStatus(token);
//         if (!updateSuccess) {
//           console.warn('⚠️ Test ride status update failed');
//         }
//       }
//     }
 
//         if(followupId){
//           updateFollowUpStatus();
//         }
//       }
//     } catch (err) {
//       console.error('Polling error:', err);
//     }
//   }, 5000);
 
//   return () => clearInterval(interval);
// }, [linkId]);
 
 
const handleConfirm = async (transactionId: string) => {
  try {
    const userProfile = await AsyncStorage.getItem('userProfile');
    if (!userProfile) throw new Error('User profile not found');
    const { UserId } = JSON.parse(userProfile);
    console.log('UserId from profile:', UserId);
    console.log('LinkId:', linkId);
 
    const colorKey = Array.isArray(vehicleColor) ? vehicleColor[0] : vehicleColor ?? '';
const colorMap: Record<string, string> = {
  'Spring Yellow': 'Spring Yellow',
  'Monsoon Blue': 'Monsoon Blue',
  'Summer Red': 'Summer Red',
  'Storm Grey': 'Storm Grey',
  'Winter White': 'Winter White',
};
 
 
 
    const payload = {
      userId: UserId,
      opportunityId: leadId, // 🔁 Replace with dynamic value if needed
      paymentStatus: 'SUCCESS',
      transactionId: transactionId,
      paymentMode: 'UPI',
      paymentGateway: 'cashfree',
orderAmount: Number(amount),
  VehicleColor: colorMap[colorKey],
      timestamp: new Date().toISOString(),
      gatewayResponseMessage: 'Payment processed successfully',
      customerDetails: {
        name: `${firstName} ${lastName}`,
        email: email, // 🔁 Optional: add email input if required
        phone: phone,
      },
    };
 
    const token = await getValidAccessToken(); // assumes you already implemented this
    console.log('🚀 Creating order with payload:', payload);
    const res = await fetch(
      `${API_BASE}/api/data/CreateOrder`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      }
    );
 
    const data = await res.json();
    if (!res.ok) throw new Error(data?.StatusMessage || 'Order creation failed');
 
   
 
    // Navigate to confirmation screen
    router.push({
      pathname: '/components/SplashProps',
      params: {
        title: 'Booking Created Successfully',
        subtitle: 'Thank you for booking your ride with River Indie.',
        showSubtitle: 'true',
        navigateTo: '/home',
        delay: '2500',
      },
    });
  } catch (err: any) {
    console.error('❌ Salesforce Order Error:', err.message || err);
    alert('Order creation failed');
  }
};
 
  const handleWhatsAppShare = () => {
    if (!paymentLink) return;
    const message = `Please complete your UPI payment using this link:\n${paymentLink}`;
    const url = `https://wa.me/?text=${encodeURIComponent(message)}`;
    Linking.openURL(url);
  };
 
  return (
    <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
    <SafeAreaView className="flex-1 bg-river-blue-1 px-4 pt-6">
       
       
     
      <Text className="mb-4 text-river-blue-5" style={Typography.headline4}>
        UPI Payment
      </Text>
     
      <Text className="mb-2 text-river-blue-6" style={Typography.copy1}>
        Enter amount (INR)
      </Text>
     
      <TextField
        value={amount}
        onChangeText={(text) => {
          const digitsOnly = text.replace(/[^0-9]/g, '');
          setAmount(digitsOnly);
        }}
      />
     
      <TouchableOpacity
        onPress={handleGenerateQR}
        className="mt-6 bg-river-blue-6 p-4 rounded-full shadow-sm"
        disabled={loading}
      >
        <Text className="text-white text-center font-medium" style={Typography.copy1}>
          {loading ? 'Generating...' : 'Generate QR'}
        </Text>
      </TouchableOpacity>
     
      {qrCode ? (
        <View className="mt-6 items-center">
          <View className="bg-white p-6 rounded-2xl shadow-lg mb-4">
            <Image
              source={{ uri: qrCode }}
              style={{ width: 200, height: 200 }}
              className="rounded-lg"
            />
          </View>
         
          <Text className="mt-2 text-river-blue-4 text-center mb-4" style={Typography.copy1}>
            Scan this QR code for UPI payment link
          </Text>
         
          <TouchableOpacity
            className="bg-river-blue-6 px-6 py-3 rounded-full flex-row items-center shadow-sm"
            onPress={handleWhatsAppShare}
          >
            <WhatsappIcon />
            <Text className="text-white text-center font-medium ml-2">Share via WhatsApp</Text>
          </TouchableOpacity>
        </View>
      ) : null}
       
 
         
      <AnimatedButtonsFooter
  handleCreateEnquiry={() => handleConfirm(linkId)} // ✅ wrapped with default
        handleCancel={() => router.back()}
        Typography={Typography}
      disableCreateEnquiry={!qrCode || loading}
        createEnquiryText="Confirm"
        cancelText="Cancel"
      />
 
         
       
 
     
    </SafeAreaView>
    </TouchableWithoutFeedback>
  );
}