import { h, ref, onUnmounted } from 'vue'
import { useModal, useMessage, NImage } from 'naive-ui'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useOrderStore } from '@/stores/order'
import { getUserOrdersByTradeNo } from '@/api'
import { apiBaseUrl } from '@/utils/api'

export function usePayment() {
  const modal = useModal()
  const message = useMessage()
  const router = useRouter()
  const { t } = useI18n()
  const orderStore = useOrderStore()
  const pollingTimer = ref<number | null>(null)

  onUnmounted(() => {
    if (pollingTimer.value) {
      clearInterval(pollingTimer.value)
    }
  })

  /**
   * 处理支付逻辑
   * @param selectedPayment 选择的支付方式
   * @param tradeNo 订单号
   * @returns Promise<boolean> 支付是否成功发起
   */
  async function handlePayment(selectedPayment: string, tradeNo: string): Promise<boolean> {
    try {
      const { result, platform } = await orderStore.submitPayment(selectedPayment, tradeNo)
      
      if (result.data?.status === 'success') {

        // 轮询检查订单状态
        const startPolling = (modalInstance: any) => {
          if (pollingTimer.value) {
            clearInterval(pollingTimer.value)
          }
          
          pollingTimer.value = setInterval(async () => {
            try {
              const orderResult = await getUserOrdersByTradeNo({
                path: { trade_no: tradeNo }
              })
              
              if (orderResult.data?.data?.status === 'paid') {
                clearInterval(pollingTimer.value!)
                pollingTimer.value = null
                modalInstance.destroy()
                message.success(t('Order Payment Successful'))
                router.push(`/user/orders/${tradeNo}`)
              }
            } catch (error) {
              console.error('Polling order status error:', error)
            }
          }, 6000) // 每6秒检查一次
        }

        // 显示扫码弹窗
        const showQrcodeModal = (content: string = '') => {
          const modalInstance = modal.create({
            title: t('Please use {method} to scan and pay', {method: {'alipay': t('Alipay'), 'wechat': t('WeChat'), 'unipay': t('UnionPay'), 'epay': t('Epay')}[platform]}),
            preset: 'card',
            maskClosable: false,
            style: {
              width: '300px'
            },
            content: () => h('div', {
              class: 'flex justify-center items-center'
            }, h(NImage, {
              // @ts-ignore
              src: `${apiBaseUrl}/qrcode?content=${content || result.data?.data.content}`,
              width: '100%'
            })),
            onClose: () => {
              if (pollingTimer.value) {
                clearInterval(pollingTimer.value)
                pollingTimer.value = null
              }
              router.push(`/user/orders/${tradeNo}`)
            }
          })
          
          // 开始轮询
          startPolling(modalInstance)
        }

        switch (platform) {
          case 'alipay':
            if (result.data?.data.url) {
              window.location.href = result.data?.data.url
            }
            // @ts-ignore
            if (result.data?.data.qr_code) {
              // @ts-ignore
              showQrcodeModal(result.data?.data.qr_code)
            }
            break;
          case 'paypal':
          case 'stripe':
            if (result.data?.data.url) {
              window.location.href = result.data.data.url
            }
            break;
          case 'epay':
            // @ts-ignore
            if (result.data?.data?.action === 'jump' && result.data?.data.url) {
              window.location.href = result.data.data.url
            }

            // @ts-ignore
            if (result.data?.data?.action === 'qrcode') {
              showQrcodeModal()
            }
            break;
          case 'wechat':
          case 'unipay':
            showQrcodeModal()
            break;
        }
        
        return true
      } else {
        message.error(result.data?.message || t('Payment failed'))
        return false
      }
    } catch (error) {
      console.error('Payment error:', error)
      message.error(t('Payment failed'))
      return false
    }
  }

  /**
   * 验证支付参数
   * @param selectedPayment 选择的支付方式
   * @param amount 支付金额
   * @returns 验证是否通过
   */
  function validatePayment(selectedPayment: string, amount: number): boolean {
    if (!selectedPayment && amount > 0) {
      message.error(t('Please select a payment method'))
      return false
    }
    return true
  }

  return {
    handlePayment,
    validatePayment
  }
} 