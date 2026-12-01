import { useEffect, useState } from 'react';
import { getAllFarmers } from '../db/firebase';
import { getCurrentCoopName } from '../utils/utils';

type FarmerType = {
  farmerId: string;
  femaleMenbers: number;
  maleMenbers: number;
  address: string;
  fullname: string;
  familyMembers: string;
  bio: string;
  country: string;
  gender: string;
  farm: string;
  location: string;
  region: string;
  village: string;
  village1: string;
  village2: string;
  qrCode: string;
  blockChainUrl: string;
  search: string;
};

export const useFarmers = () => {
  const [reload, setReload] = useState(false);
  const [loading, setLoading] = useState(true);
  const [farmers, setFarmers] = useState<any>([]);
  const [farmersCount, setFarmersCount] = useState(0);
  const [ownerAddress, setOwnerAddress] = useState<string | null>(null);

  const load = async () => {
    const farmerList: any = [];
    const user = localStorage.getItem('address');
    if (user !== '') {
      setOwnerAddress(user);
      setLoading(false);
    }

    const companyName = getCurrentCoopName();

    const result: any = await getAllFarmers(companyName);

    for (let i = 0; i < result.length; i += 1) {
      const farmerData = result[i].data();

      const {
        farmerId,
        femaleMenbers,
        maleMenbers,
        address,
        fullname,
        familyMembers,
        country,
        gender,
        farm,
        location,
        region,
        village,
        village1,
        village2,
        active,
      } = farmerData;

      farmerList.push({
        farmerId,
        femaleMenbers,
        maleMenbers,
        address,
        fullname,
        familyMembers,
        country,
        gender,
        farm,
        location,
        region,
        village,
        village1,
        village2,
        active: active !== false, // default true if field absent
      });
    }

    setFarmers(farmerList);
    const itemsCount = farmerList.length;
    setFarmersCount(itemsCount);
  };

  useEffect(() => {
    load();
  }, [reload]);

  return [farmers, farmersCount, ownerAddress, setReload] as const;
};
