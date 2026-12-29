import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { keepPreviousData, useInfiniteQuery, useQueryClient } from '@tanstack/react-query'
import React, { useEffect, useRef, useState } from 'react'
import loading from '@/public/assests/images/loading.svg'
import axios from 'axios'
import Image from 'next/image'
import ModalMediaBlock from './ModalMediaBlock'
import { showToast } from '@/lib/showToast'
import ButtonLoading from '../ButtonLoading'
import { isVideoMediaUrl } from '@/lib/media'
import { API_REQUEST_TIMEOUT_MS, getApiErrorMessage } from '@/lib/apiRequest'
import UploadMedia from './UploadMedia'
const MediaModel = ({ open, setOpen, selectedMedia, setSelectedMedia, isMultiple, imageOnly = false }) => {

  const queryClient = useQueryClient()

  const [previouslySelected, setPreviouslySelected] = useState([])
  const selectedMediaRef = useRef(selectedMedia)
  selectedMediaRef.current = selectedMedia

  useEffect(() => {
    if (open) setPreviouslySelected(selectedMediaRef.current)
  }, [open])

  const fetchMedia = async (page) => {
    const { data: response } = await axios.get(`/api/media?page=${page}&&limit=18&&deleteType=SD`, {
      timeout: API_REQUEST_TIMEOUT_MS,
    })
    return response
  }

  const { isPending, isError, error, data, isFetching, fetchNextPage, hasNextPage } = useInfiniteQuery({
    queryKey: ['MediaModel'],
    queryFn: async ({ pageParam }) => await fetchMedia(pageParam),
    placeholderData: keepPreviousData,
    initialPageParam: 0,
    enabled: open,
    retry: false,
    getNextPageParam: (lastPage, pages) => {
      const nextPage = pages.length
      return lastPage.hasMore ? nextPage : undefined
    }
  })

  const handleClear = () => {
    setSelectedMedia([])
    setPreviouslySelected([])
    showToast('success', 'Media selection cleared.')
  }

  const handleClose = () => {
    setSelectedMedia(previouslySelected)
    setOpen(false)

  }

  const handleSelect = () => {
    if (selectedMedia.length <= 0) {
      return showToast('error', 'Please select a media')
    }
    setPreviouslySelected(selectedMedia)
    setOpen(false)
  }

  return (

    <Dialog
      open={open}
      onOpenChange={() => setOpen(!open)}
    >
      <DialogContent onInteractOutside={(e) => e.preventDefault()}
        className="sm:max-w-[80%] h-screen p-0 py-10 bg-transparent border-0 shadow-none"
      >
        <DialogDescription className="hidden"></DialogDescription>

        <div className='h-[90vh] bg-white dark:bg-card p-3 rounded shadow'>
          <DialogHeader className="h-8 border-b">
            <div className="flex items-center justify-between gap-3">
              <DialogTitle> Media Selection </DialogTitle>
              <UploadMedia
                isMultiple={isMultiple}
                queryClient={queryClient}
                buttonLabel="Camera / Choose files"
                sources={['local', 'camera']}
                onUploaded={(media) => {
                  const eligibleMedia = imageOnly
                    ? media.filter((item) => !isVideoMediaUrl(item.secure_url))
                    : media
                  const uploadedSelection = eligibleMedia.map((item) => ({
                    _id: item._id,
                    url: item.secure_url,
                  }))
                  if (!uploadedSelection.length) return
                  setSelectedMedia(isMultiple
                    ? [...selectedMediaRef.current, ...uploadedSelection.filter((item) => !selectedMediaRef.current.some((selected) => selected._id === item._id))]
                    : [uploadedSelection[0]])
                }}
              />
            </div>
          </DialogHeader>

          <div className='h-[calc(100%-80px)] overflow-auto py-2'>
            {isPending ?
              (<div className='size-full flex justify-center items-center '>
                <Image src={loading} alt='loading' height={80} width={80} />
              </div>)
              :
              isError ?
                <div className='size-full flex justify-center items-center '>
                  <span className='text-red-500' >
                    {getApiErrorMessage(error)}
                  </span>
                </div>
                :
                <>
                  <div className='grid lg:grid-cols-6  grid-cols-3 gap-2'>
                    {
                      data?.pages?.map((page, index) => (
                        <React.Fragment key={index}>
                          {
                            page?.mediaData?.filter((media) => !imageOnly || !isVideoMediaUrl(media.secure_url)).map((media) => (
                              <ModalMediaBlock
                                key={media._id}
                                media={media}
                                selectedMedia={selectedMedia}
                                setSelectedMedia={setSelectedMedia}
                                isMultiple={isMultiple}
                                disabled={imageOnly && isVideoMediaUrl(media.secure_url)}
                              />
                              // Component > Application > Admin > ModalMediaBlock.jsx

                            ))
                          }
                        </React.Fragment>
                      ))
                    }
                  </div>

                  {hasNextPage ?
                    <div className="flex justify-center mt-6">
                      <ButtonLoading
                        type="button"
                        className="cursor-pointer"
                        loading={isFetching}
                        onClick={() => fetchNextPage()}
                        text="Load More"
                      />
                      </div>
                      :
                      <p className='text-center py-5'> 
                        Nothing more to load.
                      </p>
                    }
                </>
            }
          </div>


          <div className='h-10 pt-3 border-t flex justify-between'>
            <div>
              <Button type="button" variant="destructive" onClick={handleClear} className="cursor-pointer"> Clear All </Button>
            </div>
            <div className='flex gap-5'>
              <Button type="button" variant="secondary" onClick={handleClose} className="cursor-pointer"> Close </Button>
            </div>
            <div className='flex gap-5'>
              <Button type="button" onClick={handleSelect} className="cursor-pointer"> Select </Button>
            </div>
          </div>

        </div>
      </DialogContent>
    </Dialog>

  )
}

export default MediaModel
