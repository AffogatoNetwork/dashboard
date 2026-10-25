import * as Sentry from '@sentry/react';
import { initializeApp } from 'firebase/app';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  query,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  getDownloadURL,
  getMetadata,
  getStorage,
  ref,
  StringFormat,
  uploadBytes,
  uploadString,
} from 'firebase/storage';
import { CompanyType, FarmerType, FarmType } from '../components/common/types';
import { getAuth } from 'firebase/auth';
import { initializeAppCheck, ReCaptchaV3Provider } from 'firebase/app-check';
import { CooperativeImage } from '../utils/constants';

// TODO: Replace the following with your app's Firebase project configuration
const firebaseConfig = {
  apiKey: process.env.REACT_APP_FB_API_KEY,
  authDomain: process.env.REACT_APP_FB_AUTH_DOMAIN,
  databaseURL: process.env.REACT_APP_FB_DATABASE_URL,
  projectId: process.env.REACT_APP_FB_PROJECT_ID,
  storageBucket: process.env.REACT_APP_FB_STORAGE_BUCKET,
  messagingSenderId: process.env.REACT_APP_FB_MSG_SENDER_ID,
  appId: process.env.REACT_APP_FB_APP_ID,
};

const app = initializeApp(firebaseConfig);

// Firebase App Check: Protects Firestore and Storage against unauthorized scraping bots and AI agents
if (typeof window !== 'undefined' && process.env.REACT_APP_RECAPTCHA_SITE_KEY) {
  try {
    if (process.env.NODE_ENV === 'development') {
      // @ts-ignore
      self.FIREBASE_APPCHECK_DEBUG_TOKEN = process.env.REACT_APP_APPCHECK_DEBUG_TOKEN || true;
    }
    initializeAppCheck(app, {
      provider: new ReCaptchaV3Provider(process.env.REACT_APP_RECAPTCHA_SITE_KEY),
      isTokenAutoRefreshEnabled: true,
    });
  } catch (err) {
    console.warn('[Firebase App Check] Initialization failed or not configured:', err);
  }
}

const db = getFirestore(app);
const storage = getStorage();

const logFirebaseError = (operationName: string, error: any, extraTags?: Record<string, any>) => {
  console.error(`[Firebase Error] ${operationName} failed:`, error);
  Sentry.captureException(error, {
    level: 'error',
    tags: {
      firebase_operation: operationName,
      ...extraTags,
    },
  });
};

export const saveFarmer = async (farmer: FarmerType, image: any) => {
  try {
    if (image !== null) {
      const storageRef = ref(storage, farmer.address.trim());
      uploadBytes(storageRef, image).then((snapshot) => { });
    }
    const farmerDoc = doc(db, 'farmers', farmer.address);
    await setDoc(farmerDoc, farmer);
  } catch (error) {
    logFirebaseError('saveFarmer', error, { address: farmer?.address });
  }
};

export const saveVarietyData = async (varietyData: any, id: string) => {
  try {
    await setDoc(doc(db, 'varieties', varietyData), {
      variety: varietyData,
      createdBy: id,
      Date: Date.now().toString(),
      active: true,
    });
  } catch (error) {
    logFirebaseError('saveVarietyData', error, { variety: varietyData });
  }
};

export const uploadCertificationImage = async (name: string, image: File): Promise<string> => {
  const storageRef = ref(storage, `certifications/${name.trim()}`);
  await uploadBytes(storageRef, image);
  return await getDownloadURL(storageRef);
};

export const saveCertificationData = async (
  certificationData: any,
  id: string,
  imageUrl?: string,
) => {
  try {
    await setDoc(doc(db, 'certifications', certificationData), {
      certification: certificationData,
      Date: Date.now(),
      createdBy: id,
      active: true,
      ...(imageUrl ? { imageUrl } : {}),
    });
  } catch (error) {
    logFirebaseError('saveCertificationData', error, { certification: certificationData });
  }
};

export const getVarieties = async () => {
  const q = query(collection(db, 'varieties'));
  const querySnapshot = await getDocs(q);
  return querySnapshot.docs;
};

export const getCertifications = async (company: string) => {
  const q = query(
    collection(db, 'certifications'),
    where('createdBy', '==', company),
  );
  const querySnapshot = await getDocs(q);
  return querySnapshot.docs;
};

export const getFarmer = async (address: string) => {
  const docRef = doc(db, 'farmers', address);
  const docData = await getDoc(docRef);
  if (docData.exists()) {
    return docData.data();
  }
  return null;
};

export const getFarmerByBatche = async (result: any) => {
  let farmerDetails: any[] = [];
  if (result?.Farmer.address !== undefined) {
    getFarmer(result?.Farmer.address).then((result) => {
      farmerDetails.push(result);
    });
  }

  let farmers = result?.Farmer;
  if (farmers.length > 1) {
    farmers.forEach((element: any) => {
      getFarmer(element).then((result) => {
        farmerDetails.push(result);
      });
    });
  }
  return farmerDetails;
};

export const toggleFarmerActive = async (address: string, active: boolean) => {
  const farmerDoc = doc(db, 'farmers', address);
  await updateDoc(farmerDoc, { active });
};

export const updateFarmer = async (farmer: any, farm: any) => {
  const farmerDoc = doc(db, 'farmers', farmer);
  await updateDoc(farmerDoc, {
    farm: farm,
  });
};

export const updateFarmerImage = async (address: string, image: any) => {
  try {
    if (image !== null) {
      const storageRef = ref(storage, address.trim());
      uploadBytes(storageRef, image).then((snapshot) => {
      });
    }
  } catch (error) {
    logFirebaseError('updateFarmerImage', error, { address });
  }
};

export const updateFarms = async (Farmdata: any) => {
  try {
    const docId = Farmdata.farmerAddress.concat(
      Farmdata.name.replace(/\s/g, '').toLocaleLowerCase(),
    );
    const farmDoc = doc(db, 'farms', docId);
    await setDoc(farmDoc, Farmdata);
  } catch (error) {
    logFirebaseError('updateFarms', error, { farmerAddress: Farmdata?.farmerAddress });
  }
};

export const getAllFarmers = async (company: string) => {
  const q = query(collection(db, 'farmers'), where('company', '==', company));
  const querySnapshot = await getDocs(q);
  return querySnapshot.docs;
};

export const getAllFarmsByCompany = async (company: string) => {
  const q = query(collection(db, 'farms'), where('company', '==', company));
  const querySnapshot = await getDocs(q);
  return querySnapshot.docs;
};

export const getFarmerFarms = async (farmerAddress: string) => {
  const q = query(
    collection(db, 'farms'),
    where('farmerAddress', '==', farmerAddress),
  );
  const querySnapshot = await getDocs(q);
  const docData = querySnapshot.docs.map((doc) => doc.data());
  if (docData !== null) {
    return docData;
  }
  return null;
};

export const saveCompany = async (company: CompanyType) => {
  try {
    const companyDoc = doc(db, 'companies', company.address);
    await setDoc(companyDoc, company);
  } catch (error) {
    logFirebaseError('saveCompany', error, { companyAddress: company?.address });
  }
};

export const getCompany = async (address: string) => {
  const docRef = doc(db, 'companies', address);
  const docData = await getDoc(docRef);
  if (docData.exists()) {
    return docData.data();
  }
  return null;
};

export const getImageUrl = async (id: string) => {
  const extensions = ['', '.jpeg', '.jpg', '.png', '.webp', '.gif'];
  const trimmedId = id.trim();

  for (const ext of extensions) {
    try {
      const download = trimmedId + ext;
      const fileRef = ref(storage, download);
      const metadata = await getMetadata(fileRef);

      if (metadata.contentType?.startsWith('image/')) {
        const url = await getDownloadURL(fileRef);
        return url;
      }

      // If we find a file but it's not an image (e.g. octet-stream), 
      // stop checking other extensions and return placeholder immediately.
      break;
    } catch (error: any) {
      if (error.code !== 'storage/object-not-found') {
        throw error;
      }
    }
  }

  // Return a placeholder if not found or not an image
  return 'https://www.gravatar.com/avatar/00000000000000000000000000000000?d=mp&f=y';
};

export const getCafepsaImageUrl = async (id: string) => {
  const extensions = ['', '.jpeg', '.jpg', '.png', '.webp', '.gif'];
  const trimmedId = id.trim();

  for (const ext of extensions) {
    try {
      const download = trimmedId + ext;
      const fileRef = ref(storage, download);
      const metadata = await getMetadata(fileRef);

      if (metadata.contentType?.startsWith('image/')) {
        const url = await getDownloadURL(fileRef);
        return url;
      }

      // If we find a file but it's not an image, stop checking other extensions.
      break;
    } catch (error: any) {
      if (error.code !== 'storage/object-not-found') {
        throw error;
      }
    }
  }

  return 'https://www.gravatar.com/avatar/00000000000000000000000000000000?d=mp&f=y';
};

export const getBatchImageUrl = async (batchData: any, batchId?: string): Promise<string> => {
  // 1. If image is already a direct Firebase Storage URL
  if (
    batchData?.image &&
    typeof batchData.image === 'string' &&
    batchData.image.includes('firebasestorage.googleapis.com')
  ) {
    return batchData.image;
  }

  // 2. Extract potential IDs/filenames, stripping any pinata/ipfs/http URLs
  const candidateIds: string[] = [];
  const addCandidate = (val: any) => {
    if (!val || typeof val !== 'string') return;
    const trimmed = val.trim();
    if (!trimmed) return;

    if (trimmed.includes('/ipfs/')) {
      const parts = trimmed.split('/ipfs/');
      const hashPart = parts[parts.length - 1].split('?')[0].split('#')[0];
      if (hashPart) candidateIds.push(hashPart);
    } else if (trimmed.startsWith('ipfs://')) {
      candidateIds.push(trimmed.replace('ipfs://', '').split('/')[0]);
    } else if (!trimmed.startsWith('http://') && !trimmed.startsWith('https://')) {
      candidateIds.push(trimmed);
    }
  };

  addCandidate(batchData?.image);
  addCandidate(batchId);
  addCandidate(batchData?.ipfsHash);
  addCandidate(batchData?.Name);

  // 3. Search only in Firebase Storage (avoid Pinata)
  const folders = ['', 'batches/', 'assets/NFT/', 'assets/', 'cafepsa/', 'Proexo/', 'Comsa/', 'Copranil/', 'Commovel/'];
  const extensions = ['', '.jpeg', '.jpg', '.png', '.webp', '.gif', '.JPG', '.PNG', '.JPEG'];

  for (const rawId of candidateIds) {
    for (const folder of folders) {
      for (const ext of extensions) {
        try {
          const fileRef = ref(storage, `${folder}${rawId}${ext}`);
          const meta = await getMetadata(fileRef);
          if (meta.contentType?.startsWith('image/')) {
            const downloadUrl = await getDownloadURL(fileRef);
            return downloadUrl;
          }
        } catch (err: any) {
          // Continue searching Firebase storage
        }
      }
    }
  }

  // 4. Fallback to cooperative Firebase Storage image if registered
  const comp = (batchData?.company || batchData?.parentId || 'PROEXO').toUpperCase();
  const coopImg = CooperativeImage.find((c) => c.name.toUpperCase() === comp);
  if (coopImg?.image) {
    return coopImg.image;
  }

  return '';
};

export const getCafepsaJsonUrl = async (id: string) => {
  let download = 'CAFEPSA/' + id + '.json';
  return await getDownloadURL(ref(storage, download));
};

export const editFarm = async (data: any) => {
  let user = UserData();
  const dir = data.address + data.name.toLocaleLowerCase();
  try {
    const farmDoc = doc(db, 'farms', dir);

    const docSnap = await getDoc(farmDoc);

    if (!docSnap.exists()) {
      return;
    }

    const farmData = {
      area: data.area,
      latitude: data.latitude,
      longitude: data.longitude,
      height: data.height,
      country: data.country,
      name: data.name,
      shadow: data.shadow,
      varieties: data.varieties,
      certifications: data.certifications ?? '',
      village: data.village,
      village2: data.village2,
      updateAt: Date.now(),
      updatedBy: user.email,
    };

    await updateDoc(farmDoc, farmData);
  } catch (error) {
    logFirebaseError('editFarm', error);
  }
};

export const updateFarmByAddress = async (farmerAddress: string, updatedData: Record<string, any>) => {
  try {
    const q = query(
      collection(db, 'farms'),
      where('farmerAddress', '==', farmerAddress)
    );
    const querySnapshot = await getDocs(q);
    if (!querySnapshot.empty) {
      const docRef = querySnapshot.docs[0].ref;
      await updateDoc(docRef, updatedData);
    }
  } catch (error) {
    logFirebaseError('updateFarmByAddress', error, { farmerAddress });
  }
};

export const editFarmers = async (data: any) => {
  let user = UserData();

  const dir = data.address;

  try {
    if (!dir) {
      throw new Error('Document reference (address) is missing.');
    }

    const farmDoc = doc(db, 'farmers', dir);

    const farmData = {
      fullname: data.fullname.trim(),
      gender: data.gender,
      region: data.region || '',
      village2: data.village2,
      country: data.country,
      updateAt: Date.now(),
      updatedBy: user.email,
    };


    await updateDoc(farmDoc, farmData);
  } catch (error) {
    logFirebaseError('editFarmers', error, { address: data?.address });
  }
};

export const updateFarmerPnud = async (farmerAddress: string, pnudValue: boolean) => {
  try {
    const farmDoc = doc(db, 'farmers', farmerAddress);
    await updateDoc(farmDoc, { pnud: pnudValue, updateAt: Date.now() });
  } catch (error) {
    logFirebaseError('updateFarmerPnud', error, { farmerAddress });
  }
};

export const updateFarmerPersonalInfo = async (farmerAddress: string, data: { gender: string; region: string; village2: string; village: string; country: string }) => {
  try {
    const farmDoc = doc(db, 'farmers', farmerAddress);
    await updateDoc(farmDoc, {
      gender: data.gender,
      region: data.region || '',
      village2: data.village2,
      village: data.village,
      country: data.country,
      updateAt: Date.now(),
    });
  } catch (error) {
    logFirebaseError('updateFarmerPersonalInfo', error, { farmerAddress });
  }
};

export const editCertifications = async (data: any) => {
  let user = UserData();
  const origin = window.location.origin + '/farmers/';
  const qrCode = data.qrCode;
  const dir = qrCode.replaceAll(origin, '').trim();

  try {
    const farmDoc = doc(db, 'farmers', dir);
    const farmData = {
      fullname: data.fullname,
      area: data.area,
      usda: data.usda,
      fairtrade: data.fairtrade,
      manosdemujer: data.manosdemujer,
      spp: data.spp,
      updateAt: Date.now(),
      updatedBy: user.email,
    };
    await updateDoc(farmDoc, farmData);
    window.location.reload();
  } catch (error) {
    logFirebaseError('editCertifications', error);
  }
};

export const editMultipleCertifications = async (farmers: any[], certToToggle: string, value: number) => {
  let user = UserData();
  const origin = window.location.origin + '/farmers/';

  try {
    const promises = farmers.map(async (data) => {
      const qrCode = data.qrCode;
      if (!qrCode) return;
      const dir = qrCode.replaceAll(origin, '').trim();
      const farmDoc = doc(db, 'farmers', dir);

      const farmData = {
        [certToToggle]: value,
        updateAt: Date.now(),
        updatedBy: user.email,
      };
      await updateDoc(farmDoc, farmData);
    });

    await Promise.all(promises);
    window.location.reload();
  } catch (error) {
    logFirebaseError('editMultipleCertifications', error);
  }
};

export const updateFarmerCertifications = async (
  farmerAddress: string,
  certifications: string[],
  validityMap?: Record<string, { status: string; validUntil?: string; note?: string }>
) => {
  const user = UserData();
  const certStr = certifications.join(', ');

  const lowerCerts = certifications.map((c) => c.toLowerCase());
  const isUsda = lowerCerts.some((c) => c.includes('usda') || c.includes('orgánico') || c.includes('organico')) ? 1 : 0;
  const isFairtrade = lowerCerts.some((c) => c.includes('fair') || c.includes('comercio justo')) ? 1 : 0;
  const isManos = lowerCerts.some((c) => c.includes('manos')) ? 1 : 0;
  const isSpp = lowerCerts.some((c) => c.includes('spp') || c.includes('pequeños') || c.includes('pequenos')) ? 1 : 0;
  const isRoc = lowerCerts.some((c) => c.includes('roc')) ? 1 : 0;

  try {
    const farmerDoc = doc(db, 'farmers', farmerAddress);
    await updateDoc(farmerDoc, {
      certifications: certStr,
      certList: certifications,
      certValidity: validityMap || {},
      usda: isUsda,
      fairtrade: isFairtrade,
      manosdemujer: isManos,
      spp: isSpp,
      roc: isRoc,
      updateAt: Date.now(),
      updatedBy: user?.email || '',
    });

    const q = query(
      collection(db, 'farms'),
      where('farmerAddress', '==', farmerAddress)
    );
    const farmSnap = await getDocs(q);
    const farmUpdates = farmSnap.docs.map((d) =>
      updateDoc(d.ref, {
        certifications: certStr,
        certValidity: validityMap || {},
        updateAt: Date.now(),
        updatedBy: user?.email || '',
      })
    );
    await Promise.all(farmUpdates);
  } catch (error) {
    logFirebaseError('updateFarmerCertifications', error, { farmerAddress });
    throw error;
  }
};

export const bulkUpdateFarmersCertifications = async (
  farmerAddresses: string[],
  action: 'add' | 'remove',
  certName: string,
  validityStatus: string = 'valid'
) => {
  try {
    const promises = farmerAddresses.map(async (address) => {
      const farmerDoc = doc(db, 'farmers', address);
      const farmerSnap = await getDoc(farmerDoc);
      let currentCerts: string[] = [];
      let currentValidity: Record<string, any> = {};

      if (farmerSnap.exists()) {
        const data = farmerSnap.data();
        if (data.certList && Array.isArray(data.certList)) {
          currentCerts = [...data.certList];
        } else if (data.certifications && typeof data.certifications === 'string') {
          currentCerts = data.certifications.split(',').map((s: string) => s.trim()).filter(Boolean);
        }
        if (data.certValidity && typeof data.certValidity === 'object') {
          currentValidity = { ...data.certValidity };
        }
      }

      if (action === 'add') {
        if (!currentCerts.includes(certName)) {
          currentCerts.push(certName);
        }
        currentValidity[certName] = { status: validityStatus, updatedAt: Date.now() };
      } else if (action === 'remove') {
        currentCerts = currentCerts.filter((c) => c !== certName);
        delete currentValidity[certName];
      }

      await updateFarmerCertifications(address, currentCerts, currentValidity);
    });

    await Promise.all(promises);
  } catch (error) {
    logFirebaseError('bulkUpdateFarmersCertifications', error, { certName, action });
    throw error;
  }
};

export const toggleFarmerCertification = async (
  farmerAddress: string,
  certName: string,
  newValue: boolean
): Promise<string[]> => {
  const user = UserData();
  try {
    const farmerDoc = doc(db, 'farmers', farmerAddress);
    const farmerSnap = await getDoc(farmerDoc);

    const directFarmDoc = doc(db, 'farms', farmerAddress);
    const farmSnap = await getDoc(directFarmDoc);

    const certSet = new Set<string>();

    const parseCerts = (raw: any) => {
      if (!raw) return;
      if (Array.isArray(raw)) {
        raw.forEach((c) => typeof c === 'string' && c.trim() && certSet.add(c.trim()));
      } else if (typeof raw === 'string') {
        raw.split(',').forEach((c) => c.trim() && certSet.add(c.trim()));
      } else if (typeof raw === 'object') {
        Object.keys(raw).forEach((k) => raw[k] && certSet.add(k.trim()));
      }
    };

    if (farmerSnap.exists()) {
      const data = farmerSnap.data();
      parseCerts(data.certList);
      parseCerts(data.certifications);
    }
    if (farmSnap.exists()) {
      const data = farmSnap.data();
      parseCerts(data.certifications);
    }

    if (newValue) {
      certSet.add(certName.trim());
    } else {
      const target = certName.trim().toLowerCase();
      Array.from(certSet).forEach((c) => {
        if (c.toLowerCase() === target) certSet.delete(c);
      });
    }

    const updatedCerts = Array.from(certSet);
    const certStr = updatedCerts.join(', ');

    const lowerCerts = updatedCerts.map((c) => c.toLowerCase());
    const isUsda = lowerCerts.some((c) => c.includes('usda') || c.includes('orgánico') || c.includes('organico')) ? 1 : 0;
    const isFairtrade = lowerCerts.some((c) => c.includes('fair') || c.includes('comercio justo')) ? 1 : 0;
    const isManos = lowerCerts.some((c) => c.includes('manos')) ? 1 : 0;
    const isSpp = lowerCerts.some((c) => c.includes('spp') || c.includes('pequeños') || c.includes('pequenos')) ? 1 : 0;
    const isRoc = lowerCerts.some((c) => c.includes('roc')) ? 1 : 0;

    if (farmerSnap.exists()) {
      await updateDoc(farmerDoc, {
        certifications: certStr,
        certList: updatedCerts,
        usda: isUsda,
        fairtrade: isFairtrade,
        manosdemujer: isManos,
        spp: isSpp,
        roc: isRoc,
        updateAt: Date.now(),
        updatedBy: user?.email || '',
      });
    }

    if (farmSnap.exists()) {
      await updateDoc(directFarmDoc, {
        certifications: certStr,
        updateAt: Date.now(),
        updatedBy: user?.email || '',
      });
    }

    const q = query(
      collection(db, 'farms'),
      where('farmerAddress', '==', farmerAddress)
    );
    const querySnap = await getDocs(q);
    const updates = querySnap.docs.map((d) => {
      if (d.id !== farmerAddress) {
        return updateDoc(d.ref, {
          certifications: certStr,
          updateAt: Date.now(),
          updatedBy: user?.email || '',
        });
      }
      return Promise.resolve();
    });
    await Promise.all(updates);

    return updatedCerts;
  } catch (error) {
    logFirebaseError('toggleFarmerCertification', error, { farmerAddress, certName, newValue });
    throw error;
  }
};

export const editBatch = async (formData: any) => {
  const user = UserData();

  const docId = formData.ipfsHash; // Assuming the batch is identified by 'Name'
  try {
    const batchDoc = doc(db, 'batches', docId);

    // Retrieve the current batch data
    const docSnap = await getDoc(batchDoc);

    if (!docSnap.exists()) {
      return;
    }

    // Get the current batch data
    const currentData = docSnap.data();

    // Prepare batch data for update, keeping specific fields unchanged
    const updatedData = {
      ...currentData, // Keep existing data
      Name: formData.Name || currentData.Name,
      Description: formData.Description || currentData.Description,
      UrlCatacion: formData.UrlCatacion || currentData.UrlCatacion || '',
      UrlTrilla: formData.UrlTrilla || currentData.UrlTrilla || '',
      Profile: {
        general_description: '',
        cup_profile:
          formData['Profile.cup_profile'] ||
          currentData.Profile?.cup_profile ||
          '',
        scaa_url:
          formData['Profile.scaa_url'] || currentData.Profile?.scaa_url || '',
      },
      Roasting: {
        roast_type:
          formData['Roasting.roast_type'] ||
          currentData.Roasting?.roast_type ||
          '',
        grind_type:
          formData['Roasting.grind_type'] ||
          currentData.Roasting?.grind_type ||
          '',
        packaging:
          formData['Roasting.packaging'] ||
          currentData.Roasting?.packaging ||
          '',
        bag_size:
          formData['Roasting.bag_size'] || currentData.Roasting?.bag_size || '',
      },
      dryMill: {
        export_id:
          formData['dryMill.export_id'] || currentData.dryMill?.export_id || '',
        export_drying_id:
          formData['dryMill.export_drying_id'] ||
          currentData.dryMill?.export_drying_id ||
          '',
        facility:
          formData['dryMill.facility'] || currentData.dryMill?.facility || '',
        buyer: formData['dryMill.buyer'] || currentData.dryMill?.buyer || '',
      },
      wetMill: {
        entry_id:
          formData['wetMill.entry_id'] || currentData.wetMill?.entry_id || '',
        drying_id:
          formData['wetMill.drying_id'] || currentData.wetMill?.drying_id || '',
        facility:
          formData['wetMill.facility'] || currentData.wetMill?.facility || '',
        process:
          formData['wetMill.process'] || currentData.wetMill?.process || '',
      },
      createdAt: Date.now(),
      updatedBy: user.email,
    };

    // Update the batch data in Firestore
    await updateDoc(batchDoc, updatedData);
  } catch (error) {
    logFirebaseError('editBatch', error, { ipfsHash: formData?.ipfsHash });
  }
};

export const saveFarm = async (farm: FarmType): Promise<string> => {
  const baseId = farm.farmerAddress.replace(/[^a-zA-Z0-9-_]/g, '').slice(0, 20);
  const nameSlug = farm.name.replace(/\s/g, '').toLocaleLowerCase();
  const docId = baseId.concat(nameSlug);
  if (!docId) {
    throw new Error('Invalid farm ID: farmerAddress and name cannot both be empty.');
  }
  const farmDoc = doc(db, 'farms', docId);
  const farmData = {
    farmerAddress: farm.farmerAddress,
    fullname: farm.fullname ?? '',
    company: farm.company,
    name: farm.name,
    height: farm.height,
    area: farm.area,
    certifications: farm.certifications,
    latitude: farm.latitude,
    longitude: farm.longitude,
    bio: farm.bio,
    country: farm.country,
    region: farm.region,
    village: farm.village,
    village2: farm.village2,
    varieties: farm.varieties,
    shadow: farm.shadow,
    familyMembers: farm.familyMembers,
    ethnicGroup: farm.ethnicGroup,
  };
  await setDoc(farmDoc, farmData);
  return docId;
};

export const saveFarms = async (farms: Array<FarmType>) => {
  try {
    const batchLimit = 500;
    let currentInit = 0;
    let currentLast = farms.length;
    if (farms.length > batchLimit) {
      currentLast = batchLimit;
    }

    while (currentInit < farms.length) {
      const batch = writeBatch(db);
      const farmsBatch = farms.slice(currentInit, currentLast);

      for (let i = 0; i < farmsBatch.length; i += 1) {
        const farm = farmsBatch[i];
        // Use PXO código (farmerId) as base doc ID; fall back to eth address slug
        const baseId = farm.farmerId
          ? farm.farmerId.trim()
          : farm.farmerAddress.replace(/[^a-zA-Z0-9-_]/g, '').slice(0, 20);

        // Find a doc ID that either doesn't exist yet or belongs to this same farm
        let docId = baseId;
        let suffix = 1;
        while (true) {
          const existing = await getDoc(doc(db, 'farms', docId));
          if (!existing.exists()) break; // slot is free — use it
          const existingData = existing.data();
          if (existingData.farmerAddress === farm.farmerAddress) break; // same farmer — update in place
          // Different farmer owns this doc — try next suffix
          docId = `${baseId}#${suffix}`;
          suffix += 1;
        }

        const farmDoc = doc(db, 'farms', docId);
        batch.set(farmDoc, farm);
      }
      await batch.commit();

      currentInit = currentLast;
      const remaining = farms.length - currentLast;
      if (remaining > batchLimit) {
        currentLast += batchLimit;
      } else {
        currentLast = farms.length;
      }
    }
  } catch (error) {
    logFirebaseError('saveFarms', error);
  }
};

export const getFarms = async (company: string) => {
  const q = query(collection(db, 'farms'), where('company', '==', company));
  const querySnapshot = await getDocs(q);
  return querySnapshot.docs;
};

export const getFarm = async (id: string) => {
  const docRef = doc(db, 'farms', id);
  const docData = await getDoc(docRef);
  if (docData.exists()) {
    return docData.data();
  }
  return null;
};

export const saveBatch = async (batch: any) => {
  try {
    const docId = batch.farmerAddress.concat(batch.name.toLocaleLowerCase());
    const farmDoc = doc(db, 'batches', docId);
    const farmData = {
      farmerAddress: batch.farmerAddress,
      company: batch.company,
      name: batch.name,
      height: batch.height,
      area: batch.area,
      certifications: batch.certifications,
      latitude: batch.latitude,
      longitude: batch.longitude,
      bio: batch.bio,
      country: batch.country,
      region: batch.region,
      village: batch.village,
      village2: batch.village2,
      varieties: batch.varieties,
      shadow: batch.shadow,
      familyMembers: batch.familyMembers,
      ethnicGroup: batch.ethnicGroup,
    };
    await setDoc(farmDoc, farmData);
  } catch (error) {
    logFirebaseError('saveBatch', error, { farmerAddress: batch?.farmerAddress });
  }
};

export const createBatch = async (formData: any) => {
  const user = UserData();

  try {
    // Use id_lote as the document ID
    const docId = formData.Name;
    const batchDoc = doc(db, 'batches', docId);
    // Construct the batch data from the provided structure
    const batchData = {
      Name: formData.Name || '',
      Farm: formData.Farm || '',
      Cooperative: formData.Cooperative || '',
      Description: formData.Description || '',
      Farmers: formData.Farmers || [],
      image: formData.image || '',
      parentId: formData.parentId || '',
      ipfsHash: formData.ipfsHash || '',
      UrlCatacion: formData.UrlCatacion || '',
      UrlTrilla: formData.UrlTrilla || '',
      Profile: {
        acidity: formData.Profile.acidity || '',
        aftertaste: formData.Profile.aftertaste || '',
        aroma: formData.Profile.aroma || '',
        body: formData.Profile.body || '',
        flavor: formData.Profile.flavor || '',
        note: formData.Profile.note || '',
        sweetness: formData.Profile.sweetness || '',
        general_description: formData.Profile.general_description || '',
        cup_profile: formData.Profile.cup_profile || '',
        scaa_url: formData.Profile.scaa_url || '',
      },
      Roasting: {
        roast_date: formData.Roasting?.roast_date || '',
        roast_type: formData.Roasting?.roast_type || '',
        grind_type: formData.Roasting?.grind_type || '',
        packaging: formData.Roasting?.packaging || '',
        bag_size: formData.Roasting?.bag_size || '',
      },
      dryMill: {
        export_id: formData.dryMill?.export_id || '',
        export_drying_id: formData.dryMill?.export_drying_id || '',
        facility: formData.dryMill?.facility || '',
        latitude: formData.dryMill?.latitude || '',
        longitude: formData.dryMill?.longitude || '',
        date: formData.dryMill?.date || '',
        prep_type: formData.dryMill?.prep_type || '',
        variety: formData.dryMill?.variety || '',
        quality: formData.dryMill?.quality || '',
        coffee_type: formData.dryMill?.coffee_type || '',
        origin_cert: formData.dryMill?.origin_cert || '',
        threshing_process: formData.dryMill?.threshing_process || '',
        threshing_yield: formData.dryMill?.threshing_yield || '',
        damage_percent: formData.dryMill?.damage_percent || '',
        weight: formData.dryMill?.weight || '',
        note: formData.dryMill?.note || '',
        buyer: formData.dryMill?.buyer || '',
      },
      wetMill: {
        entry_id: formData.wetMill?.entry_id || '',
        drying_id: formData.wetMill?.drying_id || '',
        facility: formData.wetMill?.facility || '',
        latitude: formData.wetMill?.latitude || '',
        longitude: formData.wetMill?.longitude || '',
        variety: formData.wetMill?.variety || '',
        process: formData.wetMill?.process || '',
        drying_type: formData.wetMill?.drying_type || '',
        drying_hours: formData.wetMill?.drying_hours || '',
        date: formData.wetMill?.date || '',
        weight: formData.wetMill?.weight || '',
        certifications: formData.wetMill?.certifications || '',
        note: formData.wetMill?.note || '',
      },
      createdAt: Date.now(),
      createdBy: user.email,
    };

    // Save the batch data to Firestore
    await setDoc(batchDoc, batchData);

    // Convert the batch data to JSON
    const batchJson = JSON.stringify(batchData);

    // Create a reference to Firebase Storage using id_lote for the filename
    const storageRef = ref(storage, `batches/${docId}.json`);

    // Upload the JSON data as a string to Firebase Storage
    await uploadString(storageRef, batchJson);


    return true;
  } catch (error) {
    logFirebaseError('createBatch', error, { name: formData?.Name });
  }
};

export const saveFarmerData = async (farmerData: any, id: string) => {
  try {
    const farmDoc = doc(db, 'batches', id);
    const farmData = {
      address: id,
      bio: farmerData.bio,
      company: farmerData.company,
      cooperativeID: farmerData.cooperativeId,
      country: farmerData.country,
      farmerId: farmerData.farmerId,
      fullname: farmerData.fullname,
      gender: farmerData.gender,
      region: farmerData.region,
      village: farmerData.village,
      village2: farmerData.village2,
    };
    await setDoc(farmDoc, farmData);
  } catch (error) {
    logFirebaseError('saveFarmerData', error, { batchId: id });
  }
};

export const authData = () => {
  return getAuth(app);
};

export const UserData = () => {
  const dataUser = localStorage.getItem('user');
  if (dataUser !== null) {
    const myObject = JSON.parse(dataUser);
    return {
      name: myObject.displayName,
      email: myObject.email,
      photo: myObject.photoURL,
    };
  } else {
    return {
      name: '',
      email: '',
      photo: '',
    };
  }
};

export const canEdit = async (mail: string, company: string) => {
  const q = query(
    collection(db, 'permissions'),
    where('admin', '==', true),
    where('slug', '==', company),
  );
  const querySnapshot = await getDocs(q);
  return querySnapshot.docs;
};

export const updateBatchData = async (ipfsHash: string, data: Record<string, any>) => {
  const batchDoc = doc(db, 'batches', ipfsHash);
  await updateDoc(batchDoc, data);
};

export const updateBatchFarmerWeights = async (
  ipfsHash: string,
  farmerWeights: Record<string, number>,
) => {
  const batchDoc = doc(db, 'batches', ipfsHash);
  await updateDoc(batchDoc, { farmerWeights });
};

export const getBatch = async (ipfsHash: string) => {
  const docRef = doc(db, 'batches', ipfsHash);
  const docData = await getDoc(docRef);
  if (docData.exists()) {
    return docData.data();
  }
  return null;
};

export const getAllBatches = async (company: string) => {
  const targetCompany = (company || 'PROEXO').toUpperCase();
  const q = query(collection(db, 'batches'), where('parentId', '==', targetCompany));
  const querySnapshot = await getDocs(q);
  return querySnapshot.docs;
};

export const updateAllBatches = async (company: string) => {
  const targetCompany = (company || 'PROEXO').toUpperCase();
  const q = query(collection(db, 'batches'), where('parentId', '==', targetCompany));
  const querySnapshot = await getDocs(q);
  // Loop through the filtered documents.
  for (const docSnapshot of querySnapshot.docs) {
    const documentId = docSnapshot.id; // Get the document ID

    // Reference the document.
    const docRef = doc(db, 'batches', documentId);

    // Update the document with the ID in a specific field.
    await updateDoc(docRef, {
      ipfsHash: documentId, // Replace 'idField' with the actual field name where you want to store the ID
    });

  }
};

export const saveBannerImage = async (company: string, image: File) => {
  try {
    const storageRef = ref(storage, `banners/${company}`);
    await uploadBytes(storageRef, image);
    return await getDownloadURL(storageRef);
  } catch (error) {
    logFirebaseError('saveBannerImage', error, { company });
    return null;
  }
};

export const getBannerUrl = async (company: string) => {
  try {
    const storageRef = ref(storage, `banners/${company}`);
    return await getDownloadURL(storageRef);
  } catch (error: any) {
    if (error?.code !== 'storage/object-not-found') {
      logFirebaseError('getBannerUrl', error, { company });
    }
    return null;
  }
};

export const checkFirebaseConnection = async () => {
  try {
    // Attempt to access a non-existent document to minimize data transfer
    // We just want to check if we can reach the server
    const docRef = doc(db, 'connectivity_check', 'ping');
    await getDoc(docRef);
    return true;
  } catch (error) {
    logFirebaseError('checkFirebaseConnection', error);
    return false;
  }
};
