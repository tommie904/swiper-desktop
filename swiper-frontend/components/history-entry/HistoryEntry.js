'use client'

import { FETCHER, resolveProcessStatusRequest } from "../../src/app/api-endpoints"
import { Accordion, IconChevronDown, Link, Spinner } from "@heroui/react"
import { useEffect, useState } from "react"
import useSWR from "swr"

const HistoryEntry = ({ tokenId }) => {

    // States
    const [sessionId, setSessionid] = useState(null)
    const [filename, setFilename] = useState(null)
    const [downloadUrl, setDownloadUrl] = useState(null)
    const [status, setStatus] = useState(null)

    // Polling
    const { data, error, isLoading } = useSWR(resolveProcessStatusRequest(tokenId), FETCHER, { refreshInterval: 5000, dedupingInterval: 4500, refreshWhenHidden: true, })

    // Fetch
    useEffect(()=> {
        if (!tokenId) return
        async function run() {
            try {
                // const respJson = await (await fetch(resolveProcessStatusRequest(tokenId))).json()
                const entry = data?.message
                setSessionid(tokenId)
                setFilename(entry?.fileName ?? tokenId)
                setDownloadUrl(entry?.downloadURL ?? null)
                setStatus(entry?.status ?? null)
            }catch(ex){
                //console.error(ex)
            }
        }
        run()
    }, [data])

    return (
        <Accordion.Item className={"rounded-md"}>
            <Accordion.Heading>
                <Accordion.Trigger>
                    <div className='flex flex-col gap-1'>
                        <p className='font-bold'>{[filename, sessionId].filter(Boolean).join(' • ')}</p>
                        <p className='opacity-75'>{status ?? <Spinner width={18} height={18}/>}</p>
                    </div>
                    <Accordion.Indicator>
                        <IconChevronDown />
                    </Accordion.Indicator>
                </Accordion.Trigger>
            </Accordion.Heading>
            <Accordion.Panel>
                <Accordion.Body className='flex flex-col gap-2'>
                    <Link isDisabled={!downloadUrl} href={downloadUrl}>Download</Link>
                </Accordion.Body>
            </Accordion.Panel>
        </Accordion.Item>
    )
}

export default HistoryEntry