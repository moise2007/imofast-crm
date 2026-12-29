import { useState } from "react";
import {motion} from "framer-motion"
import { useTranslation } from "react-i18next";

export default function VideoAvecChargement ({src,alt,className,onClick}){
    const [chargee,setChargee] = useState(false);
    const [erreur,setErreur] = useState(false);
    const { t } = useTranslation();

    return (
        <>
            <motion.div className={`relative overflow-hidden ${className} hover:cursor-pointer w-full`}
                whileHover={{scale: 0.95 }} onClick={onClick} whileTap={{scale: 1.05}}
            >
                {
                    !chargee && !erreur && (
                        <div className="absolute inset-0 bg-gray-200 w-full animate-pulse rounded text-primary flex items-center justify-center font-bold text-lg">{t("common.brand")}</div>
                    )
                }
                {
                    !erreur ?(
                        <div className="relative min-h-80 h-full">
                            <video
                                src={src}
                                alt={alt}
                                onLoad={()=>setChargee(true)}
                                onError={()=>setErreur(true)}
                                controls
                                className={`h-full object-cover transition-opacity duration-300 ${chargee ? "opacity-100" : "opacity-0"}`}
                            />
                        </div>
                    )
                    :(
                        <div className="absolute inset-0 bg- flex items-center min-h-50 w-full justify-center">
                            <span className=" text-xs text-red-500">{t("common.unavailableVideo")}</span>
                        </div>
                    )
                }
            </motion.div>
        </>
            
    )
}