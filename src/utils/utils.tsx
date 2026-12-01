import { toast } from "react-toastify";
import { ethers } from "ethers";
import { CooperativeList, CooperativeType } from "./constants";

export const getDefaultProvider = () => {
  const url = "https://rpc.ankr.com/gnosis";
  const customHttpProvider = new ethers.providers.JsonRpcProvider(url);
  return customHttpProvider;
};

export const errorNotification = async (body: string) => {
  toast.error(body, {
    // @ts-ignore
    position: toast.POSITION.TOP_RIGHT,
    autoClose: 15000,
    hideProgressBar: true,
    delay: 500,
    pauseOnFocusLoss: false,
  });
};

export const notifyUser = async (body: string) => {
  toast.success(body, {
    // @ts-ignore
    position: toast.POSITION.TOP_RIGHT,
    autoClose: 4000,
    hideProgressBar: true,
    delay: 500,
    pauseOnFocusLoss: false,
  });
};

export const makeShortAddress = (address: string) => {
  const shortAddress = `${address.substr(0, 6).toString()}...${address
    .substr(address.length - 4, address.length)
    .toString()}`;
  return shortAddress;
};

export const isNumber = (value: string) => {
  const v = parseFloat(value);
  return !Number.isNaN(v);
};

export const isValidCellphone = (cellphone: string) => {
  const pattern = /^[0-9]{8}$/;

  return pattern.test(cellphone);
};

export const isValidEmail = (email: string) => {
  // eslint-disable-next-line
  const pattern = /^(([^<>()\[\]\\.,;:\s@"]+(\.[^<>()\[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/;

  return pattern.test(email);
};

/** Cooperative used when the host doesn't name one (local dev, preview URLs). */
export const DEFAULT_COOP_NAME = "PROEXO";

const defaultCoop = CooperativeList.find(
  (coop) => coop.name === DEFAULT_COOP_NAME,
) as CooperativeType;

const findCoopByAddress = (address: string): CooperativeType | undefined => {
  const target = (address || "").toLowerCase();
  return CooperativeList.find((coop) =>
    coop.addresses.some((a) => a.toLowerCase() === target),
  );
};

export const getCompanyName = (address: string): string =>
  findCoopByAddress(address)?.name ?? DEFAULT_COOP_NAME;

export const getCompanyAddresses = (address: string): Array<string> =>
  (findCoopByAddress(address) ?? defaultCoop).addresses;

const isLocalHost = (host: string): boolean =>
  /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host);

/**
 * Cooperative named in the host; plain localhost counts as PROEXO.
 * Returns null for other hosts (branding then uses the Affogato default).
 */
export const getCoopByHost = (host: string): CooperativeType | null => {
  const lowerHost = host.toLowerCase();
  for (let i = 1; i < CooperativeList.length; i += 1) {
    if (lowerHost.includes(CooperativeList[i].name.toLowerCase())) {
      return CooperativeList[i];
    }
  }
  return isLocalHost(lowerHost) ? defaultCoop : null;
};

export const getCompanyAddressesByHost = (host: string): Array<string> =>
  (getCoopByHost(host) ?? defaultCoop).addresses;

/** Cooperative whose data this site shows; falls back to PROEXO. */
export const getCurrentCoop = (): CooperativeType =>
  getCoopByHost(window.location.host) ?? defaultCoop;

export const getCurrentCoopName = (): string => getCurrentCoop().name;
