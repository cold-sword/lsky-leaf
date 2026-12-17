import dayjs from 'dayjs';
import 'dayjs/locale/zh-cn';
import 'dayjs/locale/en';
import relativeTime from 'dayjs/plugin/relativeTime'
import localizedFormat from 'dayjs/plugin/localizedFormat'
import duration from 'dayjs/plugin/duration'

// 导入 dayjs 插件
dayjs.extend(relativeTime)
dayjs.extend(localizedFormat)
dayjs.extend(duration)

// 默认语言 - 从环境变量获取默认值
const defaultLocale = import.meta.env.VITE_APP_DEFAULT_LOCALE || 'zh-CN'
dayjs.locale(localStorage.getItem('locale') || defaultLocale)

export default dayjs