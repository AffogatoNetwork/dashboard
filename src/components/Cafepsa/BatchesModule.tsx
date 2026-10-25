import React, { useEffect, useMemo, useState } from "react";
import { MaterialReactTable, MRT_ColumnDef, MaterialReactTableProps } from "material-react-table";
import { getAllBatches, getFarmer } from "../../db/firebase";
import Box from "@mui/material/Box";
import QRCode from "react-qr-code";
import { LinkIcon } from "../icons/link";
import { useTranslation } from "react-i18next";
import reactNodeToString from "react-node-to-string"
import ReactHTMLTableToExcel from "react-html-table-to-xlsx";
import { MRT_Localization_ES } from 'material-react-table/locales/es';
import { MRT_Localization_EN } from 'material-react-table/locales/en';
import { MRT_Localization_DE } from 'material-react-table/locales/de';
import { MRT_Localization_FR } from 'material-react-table/locales/fr';

export const BatchesModule = () => {
  const saveSvgAsPng = require('save-svg-as-png');

  const { t, i18n } = useTranslation();
  const mrtLocale = ({ es: MRT_Localization_ES, en: MRT_Localization_EN, de: MRT_Localization_DE, fr: MRT_Localization_FR } as Record<string, any>)[i18n.language] ?? MRT_Localization_ES;
  const [loading, setLoading] = useState(true);
  const [farmers, setFarmers] = useState<Array<FarmerType>>([]);
  const [farmersCount, setFarmersCount] = useState(0);
  const [ownerAddress, setOwnerAddress] = useState<string | null>(null);
  const [Data, setData] = useState<any>([]);
  const [BlockchainUrl, setBlockchainUrl] = useState<string | null>(null);
  const [tableData, setTableData] = useState<any[]>(() => Data);
  const [editingBehavior, setEditingBehavior] = useState<boolean>(false);

  const handleSaveRow: MaterialReactTableProps<any>['onEditingRowSave'] =
    async ({ exitEditingMode, row, values }) => {
      //if using flat data and simple accessorKeys/ids, you can just do a simple assignment here.
      tableData[row.index] = values;

      //send/receive api updates here
      exitEditingMode(); //required to exit editing mode
    };

  const handleOnDownloadClick = () => {
    saveSvgAsPng.saveSvgAsPng(
      document.getElementById('qr-farmer'),
      'qr-farmer',
      {
        scale: 10,
        backgroundColor: 'white',
      },
    );
  };

  const openInNewTab = (url: string | null | undefined) => {
    const urlStr = url?.toString();
    window.open(urlStr, '_blank', 'noopener,noreferrer');
  };

  type FarmerType = {
    qrCode: string;
    Name: string;
    ipfsHash: string;
    parentId: string;
    dryMill: {};
    wetMill: {};
    Profile: {};
    Roasting: {};
    Farmer: string[];
    farmerNames: { address: string; name: string }[];
  };

  useEffect(() => {
    const load = async () => {
      const farmerList = new Array<FarmerType>();
      const user = localStorage.getItem('address');
      if (user !== '') {
        setOwnerAddress(user);
        setLoading(false);
      } else {
      }

      let companyName = '';
      const rawHost = window.location.host || localStorage.getItem('host') || '';
      const url = rawHost.toString().toLowerCase();
      if (url.includes('commovel')) {
        companyName = 'COMMOVEL';
      } else if (url.includes('copracnil')) {
        companyName = 'COPRACNIL';
      } else if (url.includes('comsa')) {
        companyName = 'COMSA';
      } else if (url.includes('proexo')) {
        companyName = 'PROEXO';
      } else if (url.includes('cafepsa')) {
        companyName = 'CAFEPSA';
      } else {
        companyName = 'PROEXO';
      }

      try {
        const result = await getAllBatches(companyName);
        for (let i = 0; i < result.length; i += 1) {
          const farmerData = result[i].data();
          const {
            Name = '',
            parentId,
            ipfsHash,
            dryMill = {},
            wetMill = {},
            Profile = {},
            Roasting = {},
            Farmer = [],
          } = farmerData;

          const batchId = ipfsHash || result[i].id;
          const qrCode = window.location.origin.concat('/newbatch/').concat(batchId);
          const farmersArr = Array.isArray(Farmer) ? Farmer : Farmer ? [Farmer] : [];
          const blockChainUrl = (farmersArr && farmersArr.length > 0)
            ? `${window.location.origin}/farmer/${farmersArr[0]}`
            : `${window.location.origin}/newbatch/${batchId}`;
          if (i === 0) {
            setBlockchainUrl(blockChainUrl);
          }
          farmerList.push({
            qrCode,
            Name,
            parentId: parentId || companyName,
            ipfsHash: batchId,
            dryMill: dryMill || {},
            wetMill: wetMill || {},
            Profile: Profile || {},
            Roasting: Roasting || {},
            Farmer: farmersArr,
            farmerNames: [],
          });
        }

        // Resolve all unique farmer addresses to names
        const allAddresses = Array.from(new Set(farmerList.flatMap((b) => b.Farmer).filter(Boolean)));
        const nameMap: Record<string, string> = {};
        await Promise.all(
          allAddresses.map(async (addr) => {
            try {
              const f = await getFarmer(addr);
              nameMap[addr] = f?.fullname || addr;
            } catch (err) {
              nameMap[addr] = addr;
            }
          })
        );
        farmerList.forEach((b) => {
          b.farmerNames = b.Farmer.map((addr) => ({ address: addr, name: nameMap[addr] || addr }));
        });

        setFarmers(farmerList);
        setFarmersCount(farmerList.length);
      } catch (error) {
        console.error('Error loading batches:', error);
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  const columData = useMemo<MRT_ColumnDef<any>[]>(
    () => [
      {
        accessorFn: (row: { qrCode: any }) => `${row.qrCode} `, //accessorFn used to join multiple data into a single cell
        id: 'qrCode', //id is still required when using accessorFn instead of accessorKey
        header: t('tables.qr'),
        size: 50,
        enableSorting: false,
        enableColumnFilter: false,
        // @ts-ignore
        Cell: ({ row, renderedCellValue }) => (
          <>
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: '1rem',
              }}
            >
              <label
                htmlFor="farmerlist"
                className="btn btn-ghost h-full"
                onClick={() => {
                  setData(reactNodeToString(renderedCellValue).trim());
                  const farmerAddr = row?.original?.Farmer?.[0];
                  if (farmerAddr) {
                    setBlockchainUrl(`${window.location.origin}/farmer/${farmerAddr}`);
                  } else if (row?.original?.ipfsHash) {
                    setBlockchainUrl(`${window.location.origin}/newbatch/${row.original.ipfsHash}`);
                  }
                }}
              >
                <QRCode
                  value={reactNodeToString(renderedCellValue)}
                  size={90}
                />
              </label>
            </Box>
          </>
        ),
      },
      {
        accessorFn: (farmers: any) =>
          `${farmers.ipfsHash ? farmers.ipfsHash.substring(0, 6) : ''} , ${farmers.Name || ''}  ${farmers.parentId || ''}  `, //accessorFn used to join multiple data into a single cell
        id: 'name', //id is still required when using accessorFn instead of accessorKey
        header: t('batch-id'),
        size: 25,
        Cell(props) {
          return <div className="text-left">{props.renderedCellValue}</div>;
        },
      },
      {
        accessorFn: (farmers: any) => `${farmers.dryMill?.average_height ?? ''}`, //accessorFn used to join multiple data into a single cell
        header: t('tables.height-lot'),
        size: 15,
        Cell(props) {
          if (props.renderedCellValue === 'undefined' || !props.renderedCellValue) {
            return <div className="text-left">{'Aprox 1200'}</div>;
          }
          return (
            <div className="text-left">
              {props.renderedCellValue || 'Aprox 1200'}
            </div>
          );
        },
      },
      {
        header: t('tables.batch-weight'),
        accessorKey: 'dryMill.weight',
        size: 15,
      },
      {
        accessorFn: (farmers: any) => `${farmers.dryMill?.note ?? ''}`, //accessorFn used to join multiple data into a single cell
        header: t('tables.tasting-note'),
        size: 15,
        Cell(props) {
          if (props.renderedCellValue === '0' || props.renderedCellValue === 'undefined' || !props.renderedCellValue) {
            return <div className="text-left">{'Mayor 80'}</div>;
          }
          return <div className="text-left">{props.renderedCellValue}</div>;
        },
      },
      {
        accessorFn: (farmers: any) => `${farmers.dryMill?.cupping_url ?? ''}`, //accessorFn used to join multiple data into a single cell
        header: t('cupping_url'),
        size: 15,
        Cell: ({ renderedCellValue }) => (
          <>
            <Box
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: '1rem',
              }}
            >
              <button
                onClick={() => {
                  openInNewTab(reactNodeToString(renderedCellValue));
                }}
                className="bg-black hover:bg-slate-600 text-white font-bold py-2 px-4 rounded inline-flex  items-center"
              >
                <LinkIcon></LinkIcon>
                <>{t('open-link')}</>
              </button>
            </Box>
          </>
        ),
      },
    ],
    [i18n.language],
  );

  return (
    <>
      <div className="">
        <div className=" flex flex-row mb-1 sm:mb-0 justify-between w-full">
          <div className=" w-full h-full p-1">
            <div className="card shadow-xl bg-white">
              <div className="w-full p-5 rounded-lg">
                <div className="text-center text-xl font-bold">
                  <>{t('coffe-batches-benefied')}</>
                </div>
              </div>
              <div className="m-6">
                <div className="card-title grid justify-items-stretch">
                  <div className="justify-self-end">
                    <h4>
                      <>
                        {t('total')}: {farmersCount}
                      </>
                    </h4>
                    {ownerAddress ? (
                      <a className="link link-info">
                        <ReactHTMLTableToExcel
                          id="table-xls-button"
                          className="download-xls-button"
                          table="farmers-list"
                          filename={t('farmers')}
                          sheet={t('farmers')}
                          buttonText={'('.concat(t('download')).concat(')')}
                        />
                      </a>
                    ) : (
                      <></>
                    )}
                  </div>

                  <div className="overflow-auto">
                    <MaterialReactTable
                      columns={columData}
                      onEditingRowSave={handleSaveRow}
                      data={farmers}
                      enableHiding={false}
                      enableDensityToggle={false}
                      sortDescFirst={true}
                      enableFullScreenToggle={false}
                      enableColumnActions={false}
                      enableFilters={true}
                      localization={mrtLocale}
                      displayColumnDefOptions={{
                        'mrt-row-numbers': {
                          size: 10,
                        },
                        'mrt-row-expand': {
                          size: 10,
                        },
                      }}
                      initialState={{
                        showGlobalFilter: true,
                        isLoading: false,
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="m-4">
        <input type="checkbox" id="farmerlist" className="modal-toggle" />
        <div className="modal modal-bottom sm:modal-middle">
          <div className="modal-box relative">
            <label
              htmlFor="farmerlist"
              className="btn btn-sm bg-red-500 text-white btn-circle hover:bg-red-700 absolute right-2 top-2"
            >
              ✕
            </label>
            <div className="flex justify-center m-6">
              <div>
                <QRCode value={Data} size={300} id="qr-farmer" />
                <div className="flex pt-8 space-x-4 place-content-center">
                  <div>
                    <button
                      className="bg-gray-300 hover:bg-gray-400 text-gray-800 font-bold py-2 px-4 rounded inline-flex items-center"
                      onClick={handleOnDownloadClick}
                    >
                      <svg
                        className="fill-current w-4 h-4 mr-2"
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 20 20"
                      >
                        <path d="M13 8V2H7v6H2l8 8 8-8h-5zM0 18h20v2H0v-2z" />
                      </svg>
                      <>{t('download')}</>
                    </button>
                  </div>
                  <div>
                    <button
                      onClick={() => {
                        openInNewTab(Data);
                      }}
                      className="bg-blue-300 hover:bg-blue-400 text-white font-bold py-2 px-4 rounded inline-flex items-center"
                    >
                      <LinkIcon></LinkIcon>
                      <>{t('open-link')}</>
                    </button>
                  </div>
                </div>
                <div className="text-center items-center">
                  <br />
                  <button
                    onClick={() => {
                      openInNewTab(BlockchainUrl);
                    }}
                    className="bg-black hover:bg-slate-600 text-white font-bold py-2 px-4 rounded inline-flex  items-center"
                  >
                    <LinkIcon></LinkIcon>
                    <>{t('tables.view-blockchain')}</>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};
