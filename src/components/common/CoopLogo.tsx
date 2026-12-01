import React from "react";
import Image from "react-bootstrap/esm/Image";
import Logo from "../../assets/logo.png";
import { getCoopByHost } from "../../utils/utils";
import { coopLogos } from "./coopLogos";

type props = {
  className: string;
};

const CoopLogo = ({ className }: props) => {
  const coop = getCoopByHost(window.location.host);
  if (coop && coopLogos[coop.name]) {
    return <Image className={className} src={coopLogos[coop.name]} />;
  }
  return <Image className="logo-affogato" src={Logo} />;
};

export default CoopLogo;
