const YTDLPTitleFormats = {
    NORMAL: '%(channel)s - %(title)s.%(ext)s',
    NERDY:'[%(media_type)s] [%(upload_date)s] [%(id)s] [%(uploader_id)s] [%(duration_string)s] %(fulltitle)s.%(ext)s',
    PRETTY:'[%(id)s] %(channel)s - %(title)s.%(ext)s',
    SHORTENED:'[%(id)s] %(title)s.%(ext)s',
  }

  const TitleFormatMapping = {
    'normal': YTDLPTitleFormats.NORMAL.toString(),
    'nerdy': YTDLPTitleFormats.NERDY.toString(),
    'pretty': YTDLPTitleFormats.PRETTY.toString(),
    'shortened': YTDLPTitleFormats.SHORTENED.toString(),
  }

  module.exports = {YTDLPTitleFormats, TitleFormatMapping}