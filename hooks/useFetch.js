"use client"

import {useState, useMemo, useEffect} from 'react'
import axios from 'axios'
import { API_REQUEST_TIMEOUT_MS, getApiErrorMessage } from '@/lib/apiRequest'
// app / (root) / (admin) / admin / media / edit / [id] / page.jsx
const useFetch = (url, method = "GET", options = {}) => {
    const [data, setData] = useState(null)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState(null)
    const [refreshIndex, setRefreshIndex] = useState(0)

    const optionsString = JSON.stringify(options)
    const requestOptions = useMemo(() => {
        const opts = JSON.parse(optionsString)
        if (method === 'POST' && !opts.data) {
            return opts
        }
        return opts
    }, [method, optionsString])

    useEffect(() => {
        const apiCall = async () => {
            if (!url) {
                setData(null)
                setLoading(false)
                setError(null)
                return
            }
            setLoading(true)
            setError(null)
            try {
                const { data: response } = await axios({
                    url,
                    method,
                    ...requestOptions,
                    timeout: requestOptions.timeout ?? API_REQUEST_TIMEOUT_MS,
                    // ...(requestOptions)
                })
                if (!response.success) {
                    throw new Error(response.message)
                }
                setData(response)
            } catch (error) {
                setError(getApiErrorMessage(error))
            } finally {
                setLoading(false)
            }
        }

        apiCall();

    }, [url, method, refreshIndex, requestOptions])


    const refetch = () => {
        setRefreshIndex(prev => prev + 1)
    }
    return { data, loading, error, refetch }
}

export default useFetch