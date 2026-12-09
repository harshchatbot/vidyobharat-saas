import subprocess, sys
S='/tmp/claude-0/-home-user/d8665a38-af9a-560a-a469-45369f90371b/scratchpad'
M='/home/user/vidyobharat-saas/apps/api/data/music/soft-motivation.mp3'
ev=[l.split() for l in open(f'{S}/v5mix/sfx.txt') if l.strip()]
ins=['-i',f'{S}/v5/narration.wav','-stream_loop','-1','-i',M]
fl=[]
for i,(n,t,v) in enumerate(ev):
    ext='mp3' if n in('bell','typing','whip') else 'wav'
    ins+=['-i',f'{S}/v4/sfx/{n}.{ext}']
    ms=int(float(t)*1000); fl.append(f'[{i+2}:a]aresample=48000,aformat=channel_layouts=stereo,volume={v},adelay={ms}|{ms}[s{i}]')
# music: curious bed, ducks + darkens while Bit is stuck, warms back up at the fix
fl.append("[1:a]atrim=0:38.4,aresample=48000,aformat=channel_layouts=stereo,"
          "volume='0.16*(1-0.8*between(t,13.6,16.8))+0.06*between(t,24.9,38.4)':eval=frame,afade=t=out:st=37.4:d=1[m]")
fl.append('[0:a]aresample=48000,aformat=channel_layouts=stereo,volume=1.0[v]')
fl.append('[v][m]'+''.join(f'[s{i}]' for i in range(len(ev)))+f'amix=inputs={len(ev)+2}:normalize=0:duration=first[o]')
subprocess.run(['ffmpeg','-y','-hide_banner','-loglevel','error',*ins,'-filter_complex',';'.join(fl),'-map','[o]','-t','38.4',f'{S}/v5mix/mix_raw.wav'],check=True)
